package middlewares

import (
	"errors"
	"strings"
	"time"

	authulamodels "github.com/Authula/authula/models"
	authulaservices "github.com/Authula/authula/services"
	"github.com/gofiber/fiber/v3"
	"github.com/google/uuid"

	"house-of-wizard/api/internal/config"
	"house-of-wizard/api/internal/lib"
	"house-of-wizard/api/internal/lib/apperr"
	"house-of-wizard/api/internal/lib/constant"
)

// bearerToken returns the token of an "Authorization: Bearer <token>" header,
// or "" when the header is absent or uses another scheme.
func bearerToken(header string) string {
	scheme, token, _ := strings.Cut(header, " ")
	if !strings.EqualFold(scheme, "Bearer") {
		return ""
	}
	return strings.TrimSpace(token)
}

// Authorization requires a valid JWT access token or a live Authula session
// cookie of an account in good standing, and stores the user's id and role for
// handlers (see lib.ContextGetUID and lib.ContextGetRole). It mirrors the "bearer.auth.optional" + "session.auth"
// checks for routes outside the Authula handler; sliding session renewal
// still happens on Authula's own routes (e.g. /me).
func (m *Middlewares) Authorization(c fiber.Ctx) error {
	userID := m.bearerUserID(c)
	if userID == "" {
		userID = m.sessionUserID(c)
	}

	uid, err := uuid.Parse(userID)
	if err != nil {
		return apperr.ErrUnauthorized
	}

	// Checked on every request rather than at sign-in, so it covers every way
	// to sign in and takes effect at once.
	roleID, allowed, err := m.app.Repositories.User.Access(c.Context(), uid)
	if isNotFound(err) {
		return apperr.ErrUnauthorized
	}
	if err != nil {
		return err
	}
	if !allowed {
		return apperr.New(apperr.KindForbidden, "your account is inactive or blocked, please contact support")
	}

	lib.ContextSetUID(c, uid)
	lib.ContextSetRole(c, roleID)
	return c.Next()
}

func isNotFound(err error) bool {
	var ae *apperr.Error
	return errors.As(err, &ae) && ae.Kind == apperr.KindNotFound
}

// bearerUserID returns the user a valid access token belongs to, or "". The
// jwt plugin verifies the signature and expiry and that the token's session
// still exists, so signing out revokes it. It does not check that the session
// is still live, so that is checked here.
func (m *Middlewares) bearerUserID(c fiber.Ctx) string {
	token := bearerToken(c.Get(fiber.HeaderAuthorization))
	if token == "" {
		return ""
	}

	jwt, ok := m.app.Auth.ServiceRegistry.Get(authulamodels.ServiceJWT.String()).(authulaservices.JWTService)
	if !ok {
		return ""
	}
	actor, err := jwt.ValidateToken(c.Context(), token)
	if err != nil || actor.Type != authulamodels.ActorUser {
		return ""
	}

	sessionID, _ := actor.Claims["session_id"].(string)
	session, err := m.app.Auth.CoreServices().SessionService.GetByID(c.Context(), sessionID)
	if err != nil || session == nil || session.ExpiresAt.Before(time.Now().UTC()) {
		return ""
	}
	return actor.ID
}

// sessionUserID returns the user of a live session cookie, or "".
func (m *Middlewares) sessionUserID(c fiber.Ctx) string {
	token := c.Cookies(config.SessionCookieName)
	if token == "" {
		return ""
	}

	services := m.app.Auth.CoreServices()
	session, err := services.SessionService.GetByToken(c.Context(), services.TokenService.Hash(token))
	if err != nil || session == nil || session.ExpiresAt.Before(time.Now().UTC()) {
		return ""
	}
	return session.UserID
}

// Admin lets only admins and super admins through. It runs after Authorization,
// which reads the role.
func (m *Middlewares) Admin(c fiber.Ctx) error {
	if !constant.IsAdminRole(lib.ContextGetRole(c)) {
		return apperr.ErrForbidden
	}
	return c.Next()
}
