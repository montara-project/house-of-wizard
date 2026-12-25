package handlers

import (
	"encoding/json"
	"math/rand/v2"
	"slices"
	"strings"

	"github.com/gofiber/fiber/v3"
	"github.com/google/uuid"

	"house-of-wizard/api/internal/app"
	"house-of-wizard/api/internal/dtos"
	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/lib/midtrans"
	"house-of-wizard/api/internal/models"
	"house-of-wizard/api/internal/repositories"
)

type transactionHandler struct {
	crud[models.Transaction, dtos.CheckoutBody]
	app      *app.Application
	payments midtrans.Client
}

func newTransactionHandler(app *app.Application) *transactionHandler {
	payments := midtrans.Client{ServerKey: app.Config.Midtrans.ServerKey, SnapURL: app.Config.Midtrans.SnapURL}
	if !payments.Enabled() {
		app.Logger.Warn("payments disabled: midtrans-server-key is not set")
	}
	return &transactionHandler{app: app, payments: payments, crud: crud[models.Transaction, dtos.CheckoutBody]{
		name:    "transaction",
		repo:    &app.Repositories.Transaction,
		filters: map[string]filter{"user_id": byUUID, "payment_status": byText},
	}}
}

// List shows admins every transaction and anyone else their own.
func (h *transactionHandler) List(c fiber.Ctx) error {
	if constant.IsAdminRole(lib.ContextGetRole(c)) {
		return h.crud.List(c)
	}
	return h.ListMine(c)
}

func (h *transactionHandler) Get(c fiber.Ctx) error {
	transaction, err := ownTransaction(c, h.app)
	if err != nil {
		return err
	}
	return dtos.Get(c, transaction)
}

// ownTransaction loads the :id transaction for its buyer or an admin. To
// anyone else it does not exist.
func ownTransaction(c fiber.Ctx, app *app.Application) (models.Transaction, error) {
	id, err := pathID(c, "transaction")
	if err != nil {
		return models.Transaction{}, err
	}
	transaction, err := app.Repositories.Transaction.Get(c.Context(), id)
	if err != nil {
		return transaction, err
	}
	uid, _ := lib.ContextGetUID(c)
	if transaction.UserID != uid && !constant.IsAdminRole(lib.ContextGetRole(c)) {
		return models.Transaction{}, apperr.New(apperr.KindNotFound, "transaction not found")
	}
	return transaction, nil
}

// Create opens a payment for the chosen plans and answers with the page to pay
// on. The transaction is stored before Midtrans is called, so a notification
// always finds it.
func (h *transactionHandler) Create(c fiber.Ctx) error {
	if !h.payments.Enabled() {
		return apperr.New(apperr.KindUnavailable, "payments are not configured")
	}
	uid, err := lib.ContextGetUID(c)
	if err != nil {
		return apperr.ErrUnauthorized
	}
	var body dtos.CheckoutBody
	if err := lib.ValidateRequestBody(c, &body); err != nil {
		return err
	}
	slices.SortFunc(body.PlanIDs, func(a, b uuid.UUID) int { return slices.Compare(a[:], b[:]) })
	planIDs := slices.Compact(body.PlanIDs)

	ctx := c.Context()
	user, err := h.app.Repositories.User.Get(ctx, uid)
	if err != nil {
		return err
	}
	if user.Fullname == "" || user.Fullname == "-" {
		return apperr.New(apperr.KindBadRequest, "complete your full name in your profile before paying")
	}

	id, err := uuid.NewV7()
	if err != nil {
		return err
	}
	transactions := &h.app.Repositories.Transaction
	id, reused, err := transactions.Checkout(ctx, models.Transaction{
		Base: models.Base{ID: id}, UserID: uid, Provider: "midtrans", UniqCode: 100 + rand.IntN(900),
	}, planIDs)
	if err != nil {
		return err
	}
	transaction, err := transactions.Get(ctx, id)
	if err != nil {
		return err
	}
	if reused {
		return dtos.OK(c, dtos.CheckoutResult{TransactionID: id, PaymentURL: *transaction.PaymentURL})
	}

	page, err := h.payments.CreatePage(ctx, midtrans.Order{
		ID: id.String(), Amount: transaction.Total,
		Name: user.Fullname, Email: deref(user.Email), Phone: deref(user.Phone),
		FinishURL: h.app.Config.App.WebURL + "/payment/finish",
	})
	if err != nil {
		h.app.Logger.Error("open payment page", "transaction", id, "error", err)
		if err := transactions.Fail(ctx, id); err != nil {
			return err
		}
		return apperr.New(apperr.KindBadGateway, "the payment provider is not available, please try again")
	}
	if err := transactions.SetPaymentPage(ctx, id, page.Token, page.URL); err != nil {
		return err
	}
	return dtos.Created(c, dtos.CheckoutResult{TransactionID: id, PaymentURL: page.URL}, "transaction created")
}

func deref(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

// Notify takes Midtrans' payment notifications. It has no login: the signature
// proves who sent it. Midtrans repeats a notification until it gets a 2xx.
func (h *transactionHandler) Notify(c fiber.Ctx) error {
	raw := c.Body()
	var n midtrans.Notification
	if err := json.Unmarshal(raw, &n); err != nil {
		return apperr.New(apperr.KindBadRequest, "invalid JSON body")
	}
	if !h.payments.Authentic(n) {
		return apperr.New(apperr.KindForbidden, "invalid signature")
	}

	status, ok := n.Status()
	if !ok {
		h.app.Logger.Warn("payment notification ignored", "order", n.OrderID, "status", n.TransactionStatus)
		return dtos.Message(c, fiber.StatusOK, "ignored")
	}
	id, err := uuid.Parse(n.OrderID)
	if err != nil {
		return apperr.New(apperr.KindNotFound, "transaction not found")
	}
	amount, err := n.Amount()
	if err != nil {
		return apperr.New(apperr.KindBadRequest, "invalid gross_amount")
	}

	err = h.app.Repositories.Transaction.ApplyPayment(c.Context(), repositories.Payment{
		TransactionID: id, Amount: amount, Status: status,
		PaymentID: n.TransactionID, Type: strings.ToUpper(strings.ReplaceAll(n.PaymentType, "_", " ")), Date: n.Time(),
		// The body belongs to the request; the driver may outlive it.
		Raw: slices.Clone(raw),
	})
	if err != nil {
		return err
	}
	return dtos.Message(c, fiber.StatusOK, "ok")
}

// invoiceHandler reads the invoices that paid transactions leave behind.
type invoiceHandler struct {
	crud[models.WebinarInvoiceMember, dtos.CheckoutBody]
}

func newInvoiceHandler(app *app.Application) *invoiceHandler {
	return &invoiceHandler{crud[models.WebinarInvoiceMember, dtos.CheckoutBody]{
		name:    "invoice",
		repo:    &app.Repositories.WebinarInvoiceMember,
		filters: map[string]filter{"user_id": byUUID},
	}}
}

type analyticsHandler struct {
	app *app.Application
}

func (h *analyticsHandler) Overview(c fiber.Ctx) error {
	overview, err := h.app.Repositories.Analytics.Overview(c.Context())
	if err != nil {
		return err
	}
	return dtos.Get(c, overview)
}
