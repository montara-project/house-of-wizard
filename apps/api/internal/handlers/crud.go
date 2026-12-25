package handlers

import (
	"context"
	"strconv"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/google/uuid"

	"house-of-wizard/api/internal/dtos"
	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/models"
	"house-of-wizard/api/internal/repositories"
)

// crudRepository is what repositories.Crud gives every resource.
type crudRepository[T any] interface {
	List(context.Context, repositories.ListParams) ([]T, error)
	Count(context.Context, repositories.ListParams) (int64, error)
	Get(context.Context, uuid.UUID) (T, error)
	Insert(context.Context, T) error
	Update(context.Context, T) error
	Delete(context.Context, uuid.UUID) error
	Restore(context.Context, uuid.UUID) error
	ForceDelete(context.Context, uuid.UUID) error
}

// crud serves the endpoints every resource shares. T is the model and B the
// request body of create and update; an update replaces the whole record.
type crud[T any, B any] struct {
	// name is the resource in messages ("webinar created").
	name string
	repo crudRepository[T]
	// filters are the list's own query parameters and how to read them.
	filters map[string]filter
	// model turns a validated body into the row to store.
	model func(models.Base, B) (T, error)
}

// filter parses one query parameter into a value for the repository.
type filter func(string) (any, error)

func byUUID(s string) (any, error) { return uuid.Parse(s) }
func byBool(s string) (any, error) { return strconv.ParseBool(s) }
func byText(s string) (any, error) { return s, nil }

// params reads the pagination and the declared filters of a list request.
func (h *crud[T, B]) params(c fiber.Ctx) (repositories.ListParams, error) {
	var q dtos.ListQuery
	if err := lib.ValidateRequestQuery(c, &q); err != nil {
		return repositories.ListParams{}, err
	}
	q.Clamp()

	p := listParams(q)
	for name, parse := range h.filters {
		raw := c.Query(name)
		if raw == "" {
			continue
		}
		value, err := parse(raw)
		if err != nil {
			return p, apperr.New(apperr.KindBadRequest, "invalid %s", name)
		}
		p.Filters[name] = value
	}
	return p, nil
}

// list answers with the page p describes.
func (h *crud[T, B]) list(c fiber.Ctx, p repositories.ListParams) error {
	rows, err := h.repo.List(c.Context(), p)
	if err != nil {
		return err
	}
	total, err := h.repo.Count(c.Context(), p)
	if err != nil {
		return err
	}
	return dtos.List(c, rows, dtos.ListMeta(int(total), p.Offset, p.Limit))
}

func (h *crud[T, B]) List(c fiber.Ctx) error {
	p, err := h.params(c)
	if err != nil {
		return err
	}
	return h.list(c, p)
}

// ListMine is List limited to the caller's own rows. The repository has to
// declare a user_id filter.
func (h *crud[T, B]) ListMine(c fiber.Ctx) error {
	uid, err := lib.ContextGetUID(c)
	if err != nil {
		return apperr.ErrUnauthorized
	}
	p, err := h.params(c)
	if err != nil {
		return err
	}
	p.Filters["user_id"] = uid
	return h.list(c, p)
}

func (h *crud[T, B]) Get(c fiber.Ctx) error {
	id, err := pathID(c, h.name)
	if err != nil {
		return err
	}
	row, err := h.repo.Get(c.Context(), id)
	if err != nil {
		return err
	}
	return dtos.Get(c, row)
}

// bind validates the body and builds the row for id.
func (h *crud[T, B]) bind(c fiber.Ctx, id uuid.UUID) (row T, err error) {
	var body B
	// A body's Validate has a value receiver, so *B always implements it; Go
	// cannot express that for a type parameter.
	if err := lib.ValidateRequestBody(c, any(&body).(lib.Validatable)); err != nil {
		return row, err
	}
	return h.model(models.Base{ID: id}, body)
}

func (h *crud[T, B]) Create(c fiber.Ctx) error {
	id, err := uuid.NewV7()
	if err != nil {
		return err
	}
	row, err := h.bind(c, id)
	if err != nil {
		return err
	}
	if err := h.repo.Insert(c.Context(), row); err != nil {
		return err
	}

	// Re-read so the response carries what the database set.
	if row, err = h.repo.Get(c.Context(), id); err != nil {
		return err
	}
	return dtos.Created(c, row, h.name+" created")
}

func (h *crud[T, B]) Update(c fiber.Ctx) error {
	id, err := pathID(c, h.name)
	if err != nil {
		return err
	}
	row, err := h.bind(c, id)
	if err != nil {
		return err
	}
	if err := h.repo.Update(c.Context(), row); err != nil {
		return err
	}
	if row, err = h.repo.Get(c.Context(), id); err != nil {
		return err
	}
	return dtos.OK(c, row)
}

func (h *crud[T, B]) Delete(c fiber.Ctx) error {
	return mutateByID(c, h.name, h.repo.Delete, h.name+" deleted")
}

func (h *crud[T, B]) Restore(c fiber.Ctx) error {
	return mutateByID(c, h.name, h.repo.Restore, h.name+" restored")
}

func (h *crud[T, B]) DeletePermanently(c fiber.Ctx) error {
	return mutateByID(c, h.name, h.repo.ForceDelete, h.name+" permanently deleted")
}

// checkPeriod refuses something that ends before it starts.
func checkPeriod(start, end time.Time) error {
	if end.Before(start) {
		return apperr.New(apperr.KindBadRequest, "end_date must not be before start_date")
	}
	return nil
}
