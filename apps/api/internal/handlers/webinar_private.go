package handlers

import (
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/google/uuid"

	"house-of-wizard/api/internal/app"
	"house-of-wizard/api/internal/dtos"
	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/models"
	"house-of-wizard/api/internal/repositories"
)

type webinarBatchHandler struct {
	crud[models.WebinarBatch, dtos.WebinarBatchBody]
	batches *repositories.WebinarBatchRepository
}

func newWebinarBatchHandler(app *app.Application) *webinarBatchHandler {
	repo := &app.Repositories.WebinarBatch
	return &webinarBatchHandler{batches: repo, crud: crud[models.WebinarBatch, dtos.WebinarBatchBody]{
		name:    "batch",
		repo:    repo,
		filters: map[string]filter{"is_active": byBool, "type": byText},
		model: func(base models.Base, b dtos.WebinarBatchBody) (models.WebinarBatch, error) {
			return models.WebinarBatch{
				Base: base, InstructorID: b.InstructorID, AssistantID: b.AssistantID, Name: b.Name, Batch: b.Batch, Type: b.Type,
				StartDate: b.StartDate, EndDate: b.EndDate, Duration: b.Duration, IsActive: b.IsActive,
			}, checkPeriod(b.StartDate, b.EndDate)
		},
	}}
}

// Active answers with the batch that is open now, or null.
func (h *webinarBatchHandler) Active(c fiber.Ctx) error {
	batch, err := h.batches.Active(c.Context())
	if err != nil {
		return err
	}
	return dtos.Get(c, batch)
}

type webinarPrivateHandler struct {
	crud[models.WebinarPrivate, dtos.WebinarPrivateBody]
	privates *repositories.WebinarPrivateRepository
}

func newWebinarPrivateHandler(app *app.Application) *webinarPrivateHandler {
	repo := &app.Repositories.WebinarPrivate
	return &webinarPrivateHandler{privates: repo, crud: crud[models.WebinarPrivate, dtos.WebinarPrivateBody]{
		name:    "course",
		repo:    repo,
		filters: map[string]filter{"webinar_batch_id": byUUID, "category_id": byUUID, "instructor_id": byUUID},
		model: func(base models.Base, b dtos.WebinarPrivateBody) (models.WebinarPrivate, error) {
			return models.WebinarPrivate{
				Base: base, WebinarBatchID: b.WebinarBatchID, InstructorID: b.InstructorID, CategoryID: b.CategoryID,
				Title: b.Title, Description: b.Description, StartDate: b.StartDate, EndDate: b.EndDate,
				WebinarURL: b.WebinarURL, RecordingURL: b.RecordingURL, RecordingPrice: b.RecordingPrice, RecordingPeriod: b.RecordingPeriod,
				IsActive: b.IsActive, IsPractice: b.IsPractice, ChainID: chainOr(b.ChainID),
			}, checkPeriod(b.StartDate, b.EndDate)
		},
	}}
}

// Live answers with today's session of a batch the caller belongs to, or null,
// and how many members attended it.
func (h *webinarPrivateHandler) Live(c fiber.Ctx) error {
	uid, err := lib.ContextGetUID(c)
	if err != nil {
		return apperr.ErrUnauthorized
	}
	session, total, err := h.privates.Today(c.Context(), uid, chainOr(c.Query("chain_id")))
	if err != nil {
		return err
	}
	return dtos.List(c, session, dtos.Metadata{"total": total})
}

type webinarPrivatePlanHandler struct {
	crud[models.WebinarPrivatePlan, dtos.WebinarPrivatePlanBody]
	app *app.Application
}

func newWebinarPrivatePlanHandler(app *app.Application) *webinarPrivatePlanHandler {
	return &webinarPrivatePlanHandler{app: app, crud: crud[models.WebinarPrivatePlan, dtos.WebinarPrivatePlanBody]{
		name:    "plan",
		repo:    &app.Repositories.WebinarPrivatePlan,
		filters: map[string]filter{"webinar_batch_id": byUUID, "is_active": byBool},
		model: func(base models.Base, b dtos.WebinarPrivatePlanBody) (models.WebinarPrivatePlan, error) {
			features := make([]models.PlanFeature, len(b.Features))
			for i, f := range b.Features {
				features[i] = models.PlanFeature{Text: f.Text}
			}
			return models.WebinarPrivatePlan{
				Base: base, WebinarBatchID: b.WebinarBatchID, Title: b.Title, Description: b.Description, Discount: b.Discount,
				BasePrice: b.BasePrice, SellingPrice: b.SellingPrice, Features: features, IsActive: b.IsActive,
			}, nil
		},
	}}
}

// Active lists the plans on sale, cheapest first.
func (h *webinarPrivatePlanHandler) Active(c fiber.Ctx) error {
	p, err := h.params(c)
	if err != nil {
		return err
	}
	p.Filters["is_active"] = true
	if p.Sorted == "" {
		p.Sorted = "selling_price:asc"
	}
	return h.list(c, p)
}

// ByTransaction answers with the plan one of the caller's transactions paid for.
func (h *webinarPrivatePlanHandler) ByTransaction(c fiber.Ctx) error {
	transaction, err := ownTransaction(c, h.app)
	if err != nil {
		return err
	}
	plan, err := h.app.Repositories.WebinarPrivatePlan.ByTransaction(c.Context(), transaction.ID)
	if err != nil {
		return err
	}
	return dtos.Get(c, plan)
}

type webinarPrivateAttendanceHandler struct {
	crud[models.WebinarPrivateAttendance, dtos.WebinarPrivateAttendanceBody]
	attendances *repositories.WebinarPrivateAttendanceRepository
}

func newWebinarPrivateAttendanceHandler(app *app.Application) *webinarPrivateAttendanceHandler {
	repo := &app.Repositories.WebinarPrivateAttendance
	return &webinarPrivateAttendanceHandler{attendances: repo, crud: crud[models.WebinarPrivateAttendance, dtos.WebinarPrivateAttendanceBody]{
		name:    "attendance",
		repo:    repo,
		filters: map[string]filter{"user_id": byUUID, "webinar_private_id": byUUID, "webinar_private_member_id": byUUID},
		model: func(base models.Base, b dtos.WebinarPrivateAttendanceBody) (models.WebinarPrivateAttendance, error) {
			return models.WebinarPrivateAttendance{
				Base: base, WebinarPrivateMemberID: b.WebinarPrivateMemberID, WebinarPrivateID: &b.WebinarPrivateID,
				IsAttendance: b.IsAttendance, AttendanceDate: b.AttendanceDate,
			}, nil
		},
	}}
}

// Create records the caller's attendance of a session of their batch.
func (h *webinarPrivateAttendanceHandler) Create(c fiber.Ctx) error {
	uid, err := lib.ContextGetUID(c)
	if err != nil {
		return apperr.ErrUnauthorized
	}
	var body dtos.AttendPrivateBody
	if err := lib.ValidateRequestBody(c, &body); err != nil {
		return err
	}
	id, err := uuid.NewV7()
	if err != nil {
		return err
	}

	row := models.WebinarPrivateAttendance{
		Base: models.Base{ID: id}, WebinarPrivateID: &body.WebinarPrivateID, IsAttendance: true, AttendanceDate: time.Now(),
	}
	if err := h.attendances.Attend(c.Context(), uid, row); err != nil {
		return err
	}
	if row, err = h.repo.Get(c.Context(), id); err != nil {
		return err
	}
	return dtos.Created(c, row, "attendance recorded")
}

// MineBySlug answers with the caller's attendance of one session, or null.
func (h *webinarPrivateAttendanceHandler) MineBySlug(c fiber.Ctx) error {
	uid, err := lib.ContextGetUID(c)
	if err != nil {
		return apperr.ErrUnauthorized
	}
	row, err := h.attendances.ByUserAndSlug(c.Context(), uid, c.Params("slug"))
	if err != nil {
		return err
	}
	return dtos.Get(c, row)
}
