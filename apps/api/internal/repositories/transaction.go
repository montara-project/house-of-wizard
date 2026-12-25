package repositories

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"time"

	"github.com/google/uuid"

	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/models"
)

// TransactionRepository manages purchases of plans.
type TransactionRepository struct {
	Crud[models.Transaction]
}

func newTransactionRepository(base BaseRepository) TransactionRepository {
	return TransactionRepository{newCrud(base, spec[models.Transaction]{
		table: "transactions",
		label: "transaction",
		joins: `LEFT JOIN users u ON u.id = t.user_id`,
		doc: `(to_jsonb(t) - 'payment_callback') || jsonb_build_object('user', ` + userDoc("u") + `, 'details', (
			SELECT jsonb_agg(to_jsonb(d) || jsonb_build_object('plan_title', p.title) ORDER BY d.created_at)
			FROM transaction_details d
			LEFT JOIN webinar_private_plans p ON p.id = d.webinar_private_plan_id
			WHERE d.transaction_id = t.id AND d.deleted_at IS NULL))`,
		sort:   map[string]string{"total": "t.total", "payment_status": "t.payment_status", "payment_date": "t.payment_date"},
		search: []string{"u.fullname", "u.email", "t.payment_id"},
		filters: map[string]string{
			"user_id":        `t.user_id = $%d`,
			"payment_status": `t.payment_status = $%d`,
		},
		values: func(t models.Transaction) []column {
			return []column{
				{"user_id", t.UserID}, {"provider", t.Provider}, {"uniq_code", t.UniqCode}, {"total", t.Total}, {"payment_status", t.PaymentStatus},
			}
		},
	})}
}

const (
	// paymentPageTTL is how long an unpaid transaction's payment page is handed
	// out again. A Snap page lives for 24 hours; the margin keeps a customer
	// from landing on one about to close.
	paymentPageTTL = "23 hours"
	// paymentPageWait is how long a transaction may stay without a payment page
	// before its request is taken for dead.
	paymentPageWait = "1 minute"
)

// Checkout opens a pending transaction for the plans, priced from the
// database, or returns the user's unpaid one for exactly the same plans.
// The caller supplies t.ID, t.UserID, t.Provider and t.UniqCode.
func (r *TransactionRepository) Checkout(ctx context.Context, t models.Transaction, planIDs []uuid.UUID) (id uuid.UUID, reused bool, err error) {
	ids := make([]string, len(planIDs))
	for i, planID := range planIDs {
		ids[i] = planID.String()
	}

	err = lib.WithTransaction(ctx, r.DB, func(tx *sql.Tx) error {
		if err := lockUser(ctx, tx, t.UserID); err != nil {
			return err
		}

		var found int
		var joined bool
		err := tx.QueryRowContext(ctx, `
			SELECT count(*), coalesce(sum(p.selling_price), 0), coalesce(bool_or(m.id IS NOT NULL), false)
			FROM webinar_private_plans p
			LEFT JOIN webinar_private_members m ON m.webinar_batch_id = p.webinar_batch_id AND m.user_id = $2 AND m.deleted_at IS NULL
			WHERE p.id = ANY($1::uuid[]) AND p.is_active AND p.deleted_at IS NULL`,
			ids, t.UserID,
		).Scan(&found, &t.Total, &joined)
		if err != nil {
			return err
		}
		if found != len(ids) {
			return apperr.New(apperr.KindNotFound, "one or more plans are not available")
		}
		if joined {
			return apperr.New(apperr.KindConflict, "you are already a member of this batch")
		}

		var hasPage bool
		err = tx.QueryRowContext(ctx, `
			SELECT t.id, t.payment_url IS NOT NULL
			FROM transactions t
			WHERE t.user_id = $1 AND t.payment_status = 'pending' AND t.deleted_at IS NULL
				AND t.created_at > now() - CASE WHEN t.payment_url IS NULL THEN interval '`+paymentPageWait+`' ELSE interval '`+paymentPageTTL+`' END
				AND (SELECT array_agg(d.webinar_private_plan_id ORDER BY d.webinar_private_plan_id) FROM transaction_details d WHERE d.transaction_id = t.id)
					= (SELECT array_agg(p ORDER BY p) FROM unnest($2::uuid[]) p)
			ORDER BY t.created_at DESC LIMIT 1`,
			t.UserID, ids,
		).Scan(&id, &hasPage)
		if err == nil && !hasPage {
			return apperr.New(apperr.KindConflict, "your payment is being prepared, try again in a moment")
		}
		if err == nil {
			reused = true
			return nil
		}
		if !errors.Is(err, sql.ErrNoRows) {
			return err
		}

		id = t.ID
		t.Total += int64(t.UniqCode)
		t.PaymentStatus = constant.PaymentPending
		if err := r.insert(ctx, tx, t); err != nil {
			return err
		}
		_, err = tx.ExecContext(ctx, `
			INSERT INTO transaction_details (transaction_id, webinar_private_plan_id)
			SELECT $1, unnest($2::uuid[])`, t.ID, ids)
		return err
	})
	return id, reused, err
}

// SetPaymentPage stores where the customer pays.
func (r *TransactionRepository) SetPaymentPage(ctx context.Context, id uuid.UUID, token, url string) error {
	_, err := r.execContext(ctx, `
		UPDATE transactions SET payment_token = $2, payment_url = $3, updated_at = now() WHERE id = $1`, id, token, url)
	return err
}

// Fail closes a transaction that never reached the payment provider.
func (r *TransactionRepository) Fail(ctx context.Context, id uuid.UUID) error {
	_, err := r.execContext(ctx, `
		UPDATE transactions SET payment_status = 'failed', updated_at = now()
		WHERE id = $1 AND payment_status = 'pending'`, id)
	return err
}

// Payment is a verified notification about one transaction.
type Payment struct {
	TransactionID uuid.UUID
	// Amount is what the provider says was charged, in rupiah.
	Amount int64
	Status string
	// PaymentID is the provider's own id of the payment.
	PaymentID string
	Type      string
	Date      time.Time
	Raw       json.RawMessage
}

// ApplyPayment moves a transaction to the notified status. Notifications come
// more than once and out of order: a paid transaction never changes again, and
// a pending one never reopens a closed transaction. The first paid notification
// grants the memberships and stores the invoices, all in one transaction.
func (r *TransactionRepository) ApplyPayment(ctx context.Context, p Payment) error {
	return lib.WithTransaction(ctx, r.DB, func(tx *sql.Tx) error {
		var total int64
		var status string
		err := tx.QueryRowContext(ctx, `
			SELECT total, payment_status FROM transactions WHERE id = $1 FOR UPDATE`, p.TransactionID,
		).Scan(&total, &status)
		if err != nil {
			return translateNotFound("transactions", err)
		}
		if p.Amount != total {
			return apperr.New(apperr.KindBadRequest, "amount does not match the transaction")
		}

		isLatePending := p.Status == constant.PaymentPending && status != constant.PaymentPending
		if constant.IsPaid(status) || isLatePending {
			return nil
		}

		_, err = tx.ExecContext(ctx, `
			UPDATE transactions
			SET payment_status = $2, payment_id = $3, payment_type = $4, payment_method = $4,
				payment_date = $5, payment_callback = $6, updated_at = now()
			WHERE id = $1`,
			p.TransactionID, p.Status, p.PaymentID, p.Type, p.Date, []byte(p.Raw))
		if err != nil || !constant.IsPaid(p.Status) {
			return err
		}

		_, err = tx.ExecContext(ctx, `
			INSERT INTO webinar_private_members (user_id, webinar_batch_id, start_date, end_date)
			SELECT DISTINCT t.user_id, b.id, b.start_date, b.end_date
			FROM transactions t
			JOIN transaction_details d ON d.transaction_id = t.id
			JOIN webinar_private_plans p ON p.id = d.webinar_private_plan_id
			JOIN webinar_batches b ON b.id = p.webinar_batch_id
			WHERE t.id = $1
			ON CONFLICT (user_id, webinar_batch_id) WHERE deleted_at IS NULL DO NOTHING`, p.TransactionID)
		if err != nil {
			return err
		}

		_, err = tx.ExecContext(ctx, `
			INSERT INTO webinar_invoice_members (user_id, webinar_batch, webinar_plan, transaction)
			SELECT t.user_id, to_jsonb(b), to_jsonb(p), to_jsonb(t) - 'payment_callback' - 'payment_token'
			FROM transactions t
			JOIN transaction_details d ON d.transaction_id = t.id
			JOIN webinar_private_plans p ON p.id = d.webinar_private_plan_id
			JOIN webinar_batches b ON b.id = p.webinar_batch_id
			WHERE t.id = $1`, p.TransactionID)
		return err
	})
}

// WebinarInvoiceMemberRepository reads the invoices ApplyPayment stores.
type WebinarInvoiceMemberRepository struct {
	Crud[models.WebinarInvoiceMember]
}

func newWebinarInvoiceMemberRepository(base BaseRepository) WebinarInvoiceMemberRepository {
	return WebinarInvoiceMemberRepository{newCrud(base, spec[models.WebinarInvoiceMember]{
		table:   "webinar_invoice_members",
		label:   "invoice",
		joins:   `LEFT JOIN users u ON u.id = t.user_id`,
		doc:     `to_jsonb(t) || jsonb_build_object('user', ` + userDoc("u") + `)`,
		search:  []string{"u.fullname", "u.email"},
		filters: map[string]string{"user_id": `t.user_id = $%d`},
		// Invoices are snapshots: nothing writes them through Insert or Update.
		values: func(models.WebinarInvoiceMember) []column { return nil },
	})}
}
