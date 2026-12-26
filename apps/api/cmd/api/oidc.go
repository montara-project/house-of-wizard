package main

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log/slog"
	"net/http"
	"net/url"
	"strings"
	"sync"
	"time"

	authulamodels "github.com/Authula/authula/models"
	authulaservices "github.com/Authula/authula/services"
	authulautil "github.com/Authula/authula/util"
	"github.com/google/uuid"

	"house-of-wizard/api/internal/config"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/repositories"
)

// oidcProvider is the name of the admin single sign-on provider in Authula,
// and so the last segment of its callback path.
const oidcProvider = "oidc"

// oauthCallbackPath is where OAuth providers send the browser back to; the
// provider name follows it.
const oauthCallbackPath = authBasePath + "/oauth2/callback/"

type oidcDiscovery struct {
	Issuer                string `json:"issuer"`
	AuthorizationEndpoint string `json:"authorization_endpoint"`
	TokenEndpoint         string `json:"token_endpoint"`
	UserinfoEndpoint      string `json:"userinfo_endpoint"`
}

// discoverOIDC reads the issuer's /.well-known/openid-configuration. The
// document must name that same issuer (OpenID Connect Discovery, section 4.3).
func discoverOIDC(ctx context.Context, issuer string) (d oidcDiscovery, err error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, issuer+"/.well-known/openid-configuration", nil)
	if err != nil {
		return d, err
	}
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return d, err
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return d, fmt.Errorf("discovery answered %d", resp.StatusCode)
	}
	if err := json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(&d); err != nil {
		return d, fmt.Errorf("decode discovery: %w", err)
	}
	if strings.TrimSuffix(d.Issuer, "/") != issuer {
		return d, fmt.Errorf("discovery names issuer %q, want %q", d.Issuer, issuer)
	}
	// Authula refuses to start with an endpoint that is missing or insecure.
	for _, endpoint := range []string{d.AuthorizationEndpoint, d.TokenEndpoint, d.UserinfoEndpoint} {
		if !isSecureURL(endpoint) {
			return d, fmt.Errorf("discovery names endpoint %q, want an https URL", endpoint)
		}
	}
	return d, nil
}

// isSecureURL reports whether s is an absolute https URL, or an http one on
// this machine.
func isSecureURL(s string) bool {
	u, err := url.Parse(s)
	if err != nil || u.Host == "" {
		return false
	}
	return u.Scheme == "https" || (u.Scheme == "http" && authulautil.IsLocalhost(u.Host))
}

// resolveOIDC fills in the provider's endpoints. When the provider cannot be
// reached OIDC sign-in stays off until the next boot, but the API still
// starts: customers do not depend on it.
func resolveOIDC(cfg *config.ConfigOIDC, logger *slog.Logger) {
	if cfg.Issuer == "" {
		logger.Warn("oidc sign-in disabled: oidc-issuer is not set")
		return
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	d, err := discoverOIDC(ctx, cfg.Issuer)
	if err != nil {
		logger.Error("oidc sign-in disabled: discovery failed", "issuer", cfg.Issuer, "error", err)
		return
	}
	cfg.AuthURL, cfg.TokenURL, cfg.UserInfoURL = d.AuthorizationEndpoint, d.TokenEndpoint, d.UserinfoEndpoint
}

// methodsRoute is GET /methods: what the admin sign-in page may offer.
func methodsRoute(cfg config.ConfigOIDC) authulamodels.Route {
	return authulamodels.Route{
		Method: http.MethodGet,
		Path:   "/methods",
		Handler: http.HandlerFunc(func(_ http.ResponseWriter, r *http.Request) {
			reqCtx, _ := authulamodels.GetRequestContext(r.Context())
			reqCtx.SetJSONResponse(http.StatusOK, map[string]any{
				"password":  !cfg.DisablePasswordLogin,
				"oidc":      cfg.Enabled(),
				"oidc_name": cfg.ProviderName,
			})
		}),
	}
}

// createdUsers remembers the users created in the last minute, so that the
// gate can tell an account its own sign-in just created from an existing one.
type createdUsers struct {
	mu  sync.Mutex
	ids map[string]time.Time
}

const createdTTL = time.Minute

func (c *createdUsers) mark(u *authulamodels.User) error {
	c.mu.Lock()
	defer c.mu.Unlock()

	now := time.Now()
	for id, at := range c.ids {
		if now.Sub(at) > createdTTL {
			delete(c.ids, id)
		}
	}
	c.ids[u.ID] = now
	return nil
}

func (c *createdUsers) take(id string) bool {
	c.mu.Lock()
	defer c.mu.Unlock()

	_, ok := c.ids[id]
	delete(c.ids, id)
	return ok
}

// oidcGate decides what an OIDC sign-in gives. The provider's client is
// limited to the admin group, so whoever it lets through with a verified
// email becomes an Admin; a Super User stays one.
type oidcGate struct {
	autoProvision bool
	created       *createdUsers
	users         *repositories.UserRepository
	mirror        func(*authulamodels.User) error
	accounts      func() *authulaservices.CoreServices
	logger        *slog.Logger
}

// hook runs after the callback and before the session cookie (order 10) and
// the tokens (15) are issued.
func (g oidcGate) hook() authulamodels.Hook {
	return authulamodels.Hook{
		Stage:   authulamodels.HookAfter,
		Matcher: isOIDCSignIn,
		Handler: g.handle,
		Order:   5,
	}
}

// isOIDCSignIn matches a successful OIDC callback. Authula ignores case and
// surrounding spaces in the provider name, so this has to as well.
func isOIDCSignIn(reqCtx *authulamodels.RequestContext) bool {
	succeeded, _ := reqCtx.Values[authulamodels.ContextAuthSuccess.String()].(bool)
	provider, isCallback := strings.CutPrefix(reqCtx.Path, oauthCallbackPath)
	return succeeded && isCallback && strings.EqualFold(strings.TrimSpace(provider), oidcProvider)
}

func (g oidcGate) handle(reqCtx *authulamodels.RequestContext) error {
	granted, err := g.grant(reqCtx)
	if err != nil {
		// Authula only logs a failed hook and carries on with the sign-in, so
		// an error has to refuse it here.
		g.logger.Error("oidc sign-in refused", "error", err)
	}
	if !granted {
		g.refuse(reqCtx)
	}
	return nil
}

// grant makes the user an admin, and reports whether they may sign in.
func (g oidcGate) grant(reqCtx *authulamodels.RequestContext) (bool, error) {
	if reqCtx.Actor == nil {
		return false, errors.New("the callback names no user")
	}
	ctx := reqCtx.Request.Context()
	id, err := uuid.Parse(reqCtx.Actor.ID)
	if err != nil {
		return false, err
	}
	isNew := g.created.take(reqCtx.Actor.ID)
	user, err := g.accounts().UserService.GetByID(ctx, reqCtx.Actor.ID)
	if err != nil {
		return false, err
	}
	if user == nil {
		return false, errors.New("the signed-in user does not exist")
	}

	if isNew && (!g.autoProvision || !user.EmailVerified) {
		return false, g.remove(ctx, id)
	}
	if !user.EmailVerified {
		return false, nil
	}

	// Authula only logs a failed mirror hook, so write the row here as well.
	if err := g.mirror(user); err != nil {
		return false, err
	}
	roleID, allowed, err := g.users.Access(ctx, id)
	if err != nil || !allowed {
		return false, err
	}
	if constant.IsAdminRole(roleID) {
		return true, nil
	}
	if err := g.users.SetRole(ctx, id, constant.RoleAdminID); err != nil {
		return false, err
	}
	return true, nil
}

// remove deletes the account the refused sign-in created, from both tables.
func (g oidcGate) remove(ctx context.Context, id uuid.UUID) error {
	return errors.Join(
		g.accounts().UserService.Delete(ctx, id.String()),
		g.users.ForceDelete(ctx, id),
	)
}

// refuse ends the session the callback opened and sends the browser back
// without a cookie or tokens.
func (g oidcGate) refuse(reqCtx *authulamodels.RequestContext) {
	if sessionID, _ := reqCtx.Values[authulamodels.ContextSessionID.String()].(string); sessionID != "" {
		if err := g.accounts().SessionService.Delete(reqCtx.Request.Context(), sessionID); err != nil {
			g.logger.Error("end the refused oidc session", "error", err)
		}
	}
	delete(reqCtx.Values, authulamodels.ContextAuthSuccess.String())
	delete(reqCtx.Values, authulamodels.ContextSessionToken.String())
	delete(reqCtx.Values, authulamodels.ContextSessionID.String())
	reqCtx.Handled = true

	target, err := url.Parse(reqCtx.RedirectURL)
	if err != nil || reqCtx.RedirectURL == "" {
		reqCtx.SetJSONResponse(http.StatusForbidden, map[string]any{"message": "this account has no admin access"})
		return
	}
	query := target.Query()
	query.Set("error", "no-access")
	target.RawQuery = query.Encode()
	reqCtx.RedirectURL = target.String()
	reqCtx.ResponseStatus = http.StatusFound
}
