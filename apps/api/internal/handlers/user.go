package handlers

import (
	"context"
	"strings"

	authulamodels "github.com/Authula/authula/models"
	authulaservices "github.com/Authula/authula/services"
	"github.com/gofiber/fiber/v3"
	"github.com/google/uuid"

	"house-of-wizard/api/internal/app"
	"house-of-wizard/api/internal/dtos"
	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/models"
)

// userHandler serves the caller's own account and, for admins, everybody's.
// Credentials, sessions, name and email live in Authula; everything else is in
// the users table.
type userHandler struct {
	crud[models.User, dtos.UserUpdateBody]
	app *app.Application
}

func newUserHandler(app *app.Application) *userHandler {
	return &userHandler{app: app, crud: crud[models.User, dtos.UserUpdateBody]{
		name:    "user",
		repo:    &app.Repositories.User,
		filters: map[string]filter{"role_id": byUUID, "is_active": byBool},
	}}
}

func (h *userHandler) auth() *authulaservices.CoreServices { return h.app.Auth.CoreServices() }

// passwords returns the service sign-in uses, which also knows the hashes
// imported from the previous system (see cmd/api/password.go).
func (h *userHandler) passwords() authulaservices.PasswordService {
	return h.app.Auth.ServiceRegistry.Get(authulamodels.ServicePassword.String()).(authulaservices.PasswordService)
}

// me loads the caller's own row.
func (h *userHandler) me(c fiber.Ctx) (models.User, error) {
	uid, err := lib.ContextGetUID(c)
	if err != nil {
		return models.User{}, apperr.ErrUnauthorized
	}
	return h.repo.Get(c.Context(), uid)
}

func (h *userHandler) Me(c fiber.Ctx) error {
	user, err := h.me(c)
	if err != nil {
		return err
	}
	return dtos.Get(c, user)
}

func (h *userHandler) UpdateMe(c fiber.Ctx) error {
	var body dtos.ProfileBody
	if err := lib.ValidateRequestBody(c, &body); err != nil {
		return err
	}
	user, err := h.me(c)
	if err != nil {
		return err
	}
	user.Fullname, user.Phone, user.Address = body.Fullname, body.Phone, body.Address
	return h.save(c, user)
}

// save writes a user to both tables and answers with the stored row.
func (h *userHandler) save(c fiber.Ctx, user models.User) error {
	ctx := c.Context()

	// An imported user without an email has no Authula account.
	account, err := h.auth().UserService.GetByID(ctx, user.ID.String())
	if err != nil {
		return err
	}
	if account != nil && account.Name != user.Fullname {
		account.Name = user.Fullname
		if _, err := h.auth().UserService.Update(ctx, account); err != nil {
			return err
		}
	}

	if err := h.repo.Update(ctx, user); err != nil {
		return err
	}
	if user, err = h.repo.Get(ctx, user.ID); err != nil {
		return err
	}
	return dtos.OK(c, user)
}

// ChangePassword replaces the caller's password and ends every session, this
// one included, so whoever knew the old password is out.
func (h *userHandler) ChangePassword(c fiber.Ctx) error {
	var body dtos.ChangePasswordBody
	if err := lib.ValidateRequestBody(c, &body); err != nil {
		return err
	}
	user, err := h.me(c)
	if err != nil {
		return err
	}

	ctx, id := c.Context(), user.ID.String()
	account, err := h.auth().AccountService.GetByUserIDAndProvider(ctx, id, authulamodels.AuthProviderEmail.String())
	if err != nil {
		return err
	}
	if account == nil || account.Password == nil {
		return apperr.New(apperr.KindBadRequest, "this account signs in with Google and has no password")
	}
	if !h.passwords().Verify(body.OldPassword, *account.Password) {
		return apperr.New(apperr.KindBadRequest, "the current password is incorrect")
	}

	hash, err := h.passwords().Hash(body.Password)
	if err != nil {
		return err
	}
	account.Password = &hash
	if _, err := h.auth().AccountService.Update(ctx, account); err != nil {
		return err
	}
	if err := h.auth().SessionService.DeleteAllByUserID(ctx, id); err != nil {
		return err
	}
	return dtos.Message(c, fiber.StatusOK, "password changed, please sign in again")
}

func (h *userHandler) Sessions(c fiber.Ctx) error {
	return listOwn(c, h.app.Repositories.User.Sessions)
}

func (h *userHandler) AccountProviders(c fiber.Ctx) error {
	return listOwn(c, h.app.Repositories.User.AccountProviders)
}

// listOwn answers with all of the caller's rows; there are only ever a few.
func listOwn[T any](c fiber.Ctx, load func(context.Context, uuid.UUID) ([]T, error)) error {
	uid, err := lib.ContextGetUID(c)
	if err != nil {
		return apperr.ErrUnauthorized
	}
	rows, err := load(c.Context(), uid)
	if err != nil {
		return err
	}
	return dtos.List(c, rows, dtos.ListMeta(len(rows), 0, len(rows)))
}

// Create opens an account that can sign in straight away: the admin vouches
// for the email.
func (h *userHandler) Create(c fiber.Ctx) error {
	var body dtos.UserCreateBody
	if err := lib.ValidateRequestBody(c, &body); err != nil {
		return err
	}
	if err := mayAssign(c, body.RoleID); err != nil {
		return err
	}
	if _, err := h.app.Repositories.Role.Get(c.Context(), body.RoleID); err != nil {
		return apperr.New(apperr.KindBadRequest, "role does not exist")
	}

	ctx, email := c.Context(), strings.ToLower(body.Email)
	existing, err := h.auth().UserService.GetByEmail(ctx, email)
	if err != nil {
		return err
	}
	if existing != nil {
		return apperr.New(apperr.KindConflict, "a user with this email already exists")
	}

	hash, err := h.passwords().Hash(body.Password)
	if err != nil {
		return err
	}
	created, err := h.auth().UserService.Create(ctx, body.Fullname, email, true, nil, nil)
	if err != nil {
		return err
	}
	user, err := h.finishCreate(ctx, created, hash, body.RoleID)
	if err != nil {
		// Leave nothing behind, so the admin can simply try again.
		_ = h.auth().UserService.Delete(ctx, created.ID)
		_ = h.repo.ForceDelete(ctx, user.ID)
		return err
	}
	return dtos.Created(c, user, "user created")
}

// finishCreate gives a new Authula user its password and role. The returned
// user carries the id even on failure.
func (h *userHandler) finishCreate(ctx context.Context, created *authulamodels.User, hash string, roleID uuid.UUID) (user models.User, err error) {
	if user.ID, err = uuid.Parse(created.ID); err != nil {
		return user, err
	}
	if _, err := h.auth().AccountService.Create(ctx, created.ID, created.Email, authulamodels.AuthProviderEmail.String(), &hash); err != nil {
		return user, err
	}

	// Authula only logs a failed mirror hook, so write the row here as well.
	users := &h.app.Repositories.User
	mirrored := models.User{Base: user.Base, Fullname: created.Name, Email: &created.Email}
	if err := users.Upsert(ctx, mirrored); err != nil {
		return user, err
	}
	if err := users.SetRole(ctx, user.ID, roleID); err != nil {
		return user, err
	}
	stored, err := h.repo.Get(ctx, user.ID)
	if err != nil {
		return user, err
	}
	return stored, nil
}

func (h *userHandler) Update(c fiber.Ctx) error {
	user, err := h.target(c)
	if err != nil {
		return err
	}
	var body dtos.UserUpdateBody
	if err := lib.ValidateRequestBody(c, &body); err != nil {
		return err
	}
	if err := mayAssign(c, body.RoleID); err != nil {
		return err
	}

	uid, _ := lib.ContextGetUID(c)
	changesAccess := body.RoleID != user.RoleID || body.IsActive != user.IsActive || body.IsBlocked != user.IsBlocked
	if uid == user.ID && changesAccess {
		return apperr.New(apperr.KindBadRequest, "you cannot change your own role or status")
	}

	if !body.IsActive || body.IsBlocked {
		if err := h.auth().SessionService.DeleteAllByUserID(c.Context(), user.ID.String()); err != nil {
			return err
		}
	}
	user.Fullname, user.RoleID, user.IsActive, user.IsBlocked = body.Fullname, body.RoleID, body.IsActive, body.IsBlocked
	return h.save(c, user)
}

func (h *userHandler) Delete(c fiber.Ctx) error {
	user, err := h.otherTarget(c)
	if err != nil {
		return err
	}
	if err := h.repo.Delete(c.Context(), user.ID); err != nil {
		return err
	}
	if err := h.auth().SessionService.DeleteAllByUserID(c.Context(), user.ID.String()); err != nil {
		return err
	}
	return dtos.Message(c, fiber.StatusOK, "user deleted")
}

// DeletePermanently removes the user from both tables. The public row goes
// first: other records may still refer to it, which refuses the whole request.
func (h *userHandler) DeletePermanently(c fiber.Ctx) error {
	id, err := pathID(c, h.name)
	if err != nil {
		return err
	}
	// Trashed users are not readable, and trashing one already took the checks
	// of otherTarget.
	roleID, _, err := h.app.Repositories.User.Access(c.Context(), id)
	if err != nil {
		return err
	}
	if err := h.mayTouch(c, id, roleID); err != nil {
		return err
	}

	if err := h.repo.ForceDelete(c.Context(), id); err != nil {
		return err
	}
	if err := h.auth().UserService.Delete(c.Context(), id.String()); err != nil {
		return err
	}
	return dtos.Message(c, fiber.StatusOK, "user permanently deleted")
}

// target loads the :id user, refusing an admin who reaches for a super admin.
func (h *userHandler) target(c fiber.Ctx) (models.User, error) {
	id, err := pathID(c, h.name)
	if err != nil {
		return models.User{}, err
	}
	user, err := h.repo.Get(c.Context(), id)
	if err != nil {
		return user, err
	}
	return user, mayAssign(c, user.RoleID)
}

// otherTarget is target, but never the caller.
func (h *userHandler) otherTarget(c fiber.Ctx) (models.User, error) {
	user, err := h.target(c)
	if err != nil {
		return user, err
	}
	return user, h.mayTouch(c, user.ID, user.RoleID)
}

func (h *userHandler) mayTouch(c fiber.Ctx, id, roleID uuid.UUID) error {
	uid, err := lib.ContextGetUID(c)
	if err != nil {
		return apperr.ErrUnauthorized
	}
	if uid == id {
		return apperr.New(apperr.KindBadRequest, "you cannot delete your own account")
	}
	return mayAssign(c, roleID)
}

// mayAssign lets only a super admin deal with the super admin role; otherwise
// any admin could promote themselves through a second account.
func mayAssign(c fiber.Ctx, roleID uuid.UUID) error {
	if roleID == constant.RoleSuperAdminID && lib.ContextGetRole(c) != constant.RoleSuperAdminID {
		return apperr.New(apperr.KindForbidden, "only a super admin can manage super admins")
	}
	return nil
}
