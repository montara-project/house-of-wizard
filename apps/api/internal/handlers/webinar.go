package handlers

import (
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/google/uuid"

	"house-of-wizard/api/internal/app"
	"house-of-wizard/api/internal/dtos"
	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/models"
	"house-of-wizard/api/internal/repositories"
)

// byStatus accepts the values of the webinar list's status filter.
func byStatus(s string) (any, error) {
	if s != constant.WebinarActive && s != constant.WebinarArchived {
		return nil, apperr.ErrNotFound
	}
	return s, nil
}

type webinarHandler struct {
	crud[models.Webinar, dtos.WebinarBody]
	webinars *repositories.WebinarRepository
}

func newWebinarHandler(app *app.Application) *webinarHandler {
	repo := &app.Repositories.Webinar
	return &webinarHandler{webinars: repo, crud: crud[models.Webinar, dtos.WebinarBody]{
		name:    "webinar",
		repo:    repo,
		filters: map[string]filter{"status": byStatus, "chain_id": byText, "category_id": byUUID},
		model: func(base models.Base, b dtos.WebinarBody) (models.Webinar, error) {
			return models.Webinar{
				Base: base, Title: b.Title, Description: b.Description, Speakers: b.Speakers, CategoryID: b.CategoryID,
				StartDate: b.StartDate, EndDate: b.EndDate, WebinarURL: b.WebinarURL, RecordingURL: b.RecordingURL,
				IpfsCID: b.IpfsCID, IsActive: b.IsActive, IsPremium: b.IsPremium, ChainID: chainOr(b.ChainID),
			}, checkPeriod(b.StartDate, b.EndDate)
		},
	}}
}

func (h *webinarHandler) GetBySlug(c fiber.Ctx) error {
	webinar, err := h.webinars.GetBySlug(c.Context(), c.Params("slug"))
	if err != nil {
		return err
	}
	return dtos.Get(c, webinar)
}

// Latest answers with today's webinar, or null.
func (h *webinarHandler) Latest(c fiber.Ctx) error {
	webinar, err := h.webinars.Today(c.Context(), chainOr(c.Query("chain_id")))
	if err != nil {
		return err
	}
	return dtos.Get(c, webinar)
}

// Live is Latest with the number of participants as the metadata's total.
func (h *webinarHandler) Live(c fiber.Ctx) error {
	webinar, err := h.webinars.Today(c.Context(), chainOr(c.Query("chain_id")))
	if err != nil {
		return err
	}
	var total int64
	if webinar != nil {
		total = webinar.TotalParticipant
	}
	return dtos.List(c, webinar, dtos.Metadata{"total": total})
}

type webinarAttendanceHandler struct {
	crud[models.WebinarAttendance, dtos.WebinarAttendanceBody]
	attendances *repositories.WebinarAttendanceRepository
}

func newWebinarAttendanceHandler(app *app.Application) *webinarAttendanceHandler {
	repo := &app.Repositories.WebinarAttendance
	return &webinarAttendanceHandler{attendances: repo, crud: crud[models.WebinarAttendance, dtos.WebinarAttendanceBody]{
		name:    "attendance",
		repo:    repo,
		filters: map[string]filter{"user_id": byUUID, "webinar_id": byUUID, "wallet_address": byText},
		model: func(base models.Base, b dtos.WebinarAttendanceBody) (models.WebinarAttendance, error) {
			return attendance(base, b.AttendBody, b.CheckIn), nil
		},
	}}
}

func attendance(base models.Base, b dtos.AttendBody, at time.Time) models.WebinarAttendance {
	return models.WebinarAttendance{
		Base: base, WebinarID: b.WebinarID, Fullname: b.Fullname, CheckIn: at, WalletAddress: b.WalletAddress, Metadata: b.Metadata,
	}
}

// Create records the caller's attendance.
func (h *webinarAttendanceHandler) Create(c fiber.Ctx) error {
	uid, err := lib.ContextGetUID(c)
	if err != nil {
		return apperr.ErrUnauthorized
	}
	var body dtos.AttendBody
	if err := lib.ValidateRequestBody(c, &body); err != nil {
		return err
	}
	id, err := uuid.NewV7()
	if err != nil {
		return err
	}

	row := attendance(models.Base{ID: id}, body, time.Now())
	row.UserID = &uid
	if err := h.attendances.Attend(c.Context(), row); err != nil {
		return err
	}
	if row, err = h.repo.Get(c.Context(), id); err != nil {
		return err
	}
	return dtos.Created(c, row, "attendance recorded")
}

func (h *webinarAttendanceHandler) MyLatest(c fiber.Ctx) error {
	uid, err := lib.ContextGetUID(c)
	if err != nil {
		return apperr.ErrUnauthorized
	}
	row, err := h.attendances.LatestByUser(c.Context(), uid)
	if err != nil {
		return err
	}
	return dtos.Get(c, row)
}

// MineBySlug answers with the caller's attendance of one webinar, or null.
func (h *webinarAttendanceHandler) MineBySlug(c fiber.Ctx) error {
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

// LatestByWallet finds an attendance by webinar and wallet.
func (h *webinarAttendanceHandler) LatestByWallet(c fiber.Ctx) error {
	webinarID, err := uuid.Parse(c.Query("webinar_id"))
	if err != nil {
		return apperr.New(apperr.KindBadRequest, "invalid webinar_id")
	}
	row, err := h.attendances.LatestByWallet(c.Context(), webinarID, c.Query("wallet_address"))
	if err != nil {
		return err
	}
	return dtos.Get(c, row)
}

type webinarLogAttendanceHandler struct {
	crud[models.WebinarLogAttendance, dtos.WebinarLogAttendanceBody]
	logs *repositories.WebinarLogAttendanceRepository
}

func newWebinarLogAttendanceHandler(app *app.Application) *webinarLogAttendanceHandler {
	repo := &app.Repositories.WebinarLogAttendance
	return &webinarLogAttendanceHandler{logs: repo, crud: crud[models.WebinarLogAttendance, dtos.WebinarLogAttendanceBody]{
		name:    "attendance log",
		repo:    repo,
		filters: map[string]filter{"user_id": byUUID, "type": byText},
		model: func(base models.Base, b dtos.WebinarLogAttendanceBody) (models.WebinarLogAttendance, error) {
			return models.WebinarLogAttendance{
				Base: base, UserID: b.UserID, AttendanceAt: b.AttendanceAt, Type: b.Type,
				Webinar: models.AttendedWebinar{
					Title: b.Webinar.Title, Instructor: b.Webinar.Instructor, Category: b.Webinar.Category,
					StartDate: b.Webinar.StartDate.Format(time.RFC3339), EndDate: b.Webinar.EndDate.Format(time.RFC3339),
				},
			}, checkPeriod(b.Webinar.StartDate, b.Webinar.EndDate)
		},
	}}
}

// Sync adds the entries missing for recorded attendances.
func (h *webinarLogAttendanceHandler) Sync(c fiber.Ctx) error {
	added, err := h.logs.Sync(c.Context())
	if err != nil {
		return err
	}
	return dtos.OK(c, fiber.Map{"added": added})
}
