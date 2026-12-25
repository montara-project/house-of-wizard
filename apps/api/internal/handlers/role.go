package handlers

import (
	"github.com/gofiber/fiber/v3"

	"house-of-wizard/api/internal/app"
	"house-of-wizard/api/internal/dtos"
	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/models"
)

// roleHandler protects the built-in roles, whose ids the code depends on.
type roleHandler struct {
	crud[models.Role, dtos.RoleBody]
}

func newRoleHandler(app *app.Application) *roleHandler {
	return &roleHandler{crud[models.Role, dtos.RoleBody]{
		name: "role",
		repo: &app.Repositories.Role,
		model: func(base models.Base, b dtos.RoleBody) (models.Role, error) {
			return models.Role{Base: base, Name: b.Name}, nil
		},
	}}
}

// custom runs next unless :id is a built-in role.
func custom(c fiber.Ctx, next fiber.Handler) error {
	id, err := pathID(c, "role")
	if err != nil {
		return err
	}
	if constant.IsBuiltInRole(id) {
		return apperr.New(apperr.KindConflict, "a built-in role cannot be changed")
	}
	return next(c)
}

func (h *roleHandler) Update(c fiber.Ctx) error { return custom(c, h.crud.Update) }
func (h *roleHandler) Delete(c fiber.Ctx) error { return custom(c, h.crud.Delete) }
func (h *roleHandler) DeletePermanently(c fiber.Ctx) error {
	return custom(c, h.crud.DeletePermanently)
}
