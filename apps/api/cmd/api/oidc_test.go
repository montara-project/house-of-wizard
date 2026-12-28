package main

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"testing"
	"time"

	authulamodels "github.com/Authula/authula/models"
	"github.com/gofiber/fiber/v3"

	"house-of-wizard/api/internal/app"
	"house-of-wizard/api/internal/config"
	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/repositories"
)

// fakeProvider is an OIDC provider that checks PKCE and the client's secret.
type fakeProvider struct {
	*httptest.Server
	discovery map[string]string
	// challenges and claims are keyed by authorization code, which doubles as
	// the access token.
	challenges map[string]string
	claims     map[string]object
}

const (
	testClientID     = "client"
	testClientSecret = "client-secret"
)

func newFakeProvider(t *testing.T) *fakeProvider {
	p := &fakeProvider{challenges: map[string]string{}, claims: map[string]object{}}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /.well-known/openid-configuration", func(w http.ResponseWriter, _ *http.Request) {
		_ = json.NewEncoder(w).Encode(p.discovery)
	})
	mux.HandleFunc("POST /token", func(w http.ResponseWriter, r *http.Request) {
		id, secret, ok := r.BasicAuth()
		if !ok {
			id, secret = r.FormValue("client_id"), r.FormValue("client_secret")
		}
		code := r.FormValue("code")
		sum := sha256.Sum256([]byte(r.FormValue("code_verifier")))
		if id != testClientID || secret != testClientSecret || p.challenges[code] != base64.RawURLEncoding.EncodeToString(sum[:]) {
			http.Error(w, `{"error":"invalid_grant"}`, http.StatusBadRequest)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_ = json.NewEncoder(w).Encode(object{"access_token": code, "token_type": "Bearer", "expires_in": 3600})
	})
	mux.HandleFunc("GET /userinfo", func(w http.ResponseWriter, r *http.Request) {
		_ = json.NewEncoder(w).Encode(p.claims[bearer(r)])
	})
	p.Server = httptest.NewServer(mux)
	t.Cleanup(p.Close)
	p.discovery = map[string]string{
		"issuer":                 p.URL,
		"authorization_endpoint": p.URL + "/authorize",
		"token_endpoint":         p.URL + "/token",
		"userinfo_endpoint":      p.URL + "/userinfo",
	}
	return p
}

func bearer(r *http.Request) string {
	return strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
}

func TestDiscoverOIDC(t *testing.T) {
	for name, change := range map[string]map[string]string{
		"":                  {},
		"another issuer":    {"issuer": "https://other.example.com"},
		"missing endpoint":  {"userinfo_endpoint": ""},
		"insecure endpoint": {"token_endpoint": "http://id.example.com/token"},
	} {
		p := newFakeProvider(t)
		for key, value := range change {
			p.discovery[key] = value
		}
		if _, err := discoverOIDC(t.Context(), p.URL); (err == nil) != (name == "") {
			t.Errorf("%q: err = %v", name, err)
		}
	}
}

func TestValidateOIDC(t *testing.T) {
	complete := config.ConfigOIDC{Issuer: "https://id.example.com", ClientID: "id", ClientSecret: "secret"}
	noSecret, insecure, passwordless := complete, complete, complete
	noSecret.ClientSecret = ""
	insecure.Issuer = "http://id.example.com"
	passwordless.DisablePasswordLogin = true

	for _, c := range []struct {
		cfg config.ConfigOIDC
		ok  bool
	}{
		{config.ConfigOIDC{}, true},
		{complete, true},
		{passwordless, true},
		{noSecret, false},
		{insecure, false},
		{config.ConfigOIDC{DisablePasswordLogin: true}, false},
	} {
		if err := validateOIDC(c.cfg); (err == nil) != c.ok {
			t.Errorf("validateOIDC(%+v) = %v, want ok=%v", c.cfg, err, c.ok)
		}
	}
}

// TestOIDCSignIn runs the whole flow against PostgreSQL and a fake provider.
// Like TestIntegration, it wipes the database TEST_DB_DSN points at.
func TestOIDCSignIn(t *testing.T) {
	dsn := os.Getenv("TEST_DB_DSN")
	if dsn == "" {
		t.Skip("TEST_DB_DSN not set")
	}

	const adminApp = "http://localhost:3001"
	provider := newFakeProvider(t)
	logger := slog.New(slog.DiscardHandler)
	cfg := config.Config{
		App: config.ConfigApp{
			Env: config.EnvDevelopment, Port: 8080, Name: "test", Secret: "0123456789abcdef0123456789abcdef",
			TrustedProxies: "0.0.0.0", WebURL: "http://localhost:3000", CORSAllowedOrigins: adminApp,
		},
		DB:   config.ConfigDB{DSN: dsn, MaxOpenConns: 5, MaxIdleConns: 5},
		Auth: config.ConfigAuth{BaseURL: "http://localhost:8080", EmailFrom: "noreply@example.com", ResendAPIKey: "re_test"},
		OIDC: config.ConfigOIDC{
			Issuer: provider.URL, ClientID: testClientID, ClientSecret: testClientSecret, ProviderName: "Pocket ID", AutoProvision: true,
		},
	}
	resolveOIDC(&cfg.OIDC, logger)
	if !cfg.OIDC.Enabled() {
		t.Fatal("discovery left OIDC disabled")
	}

	resetDatabase(t, &cfg.DB)
	db, err := connectDB(&cfg.DB)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	repos := repositories.New(db)

	boot := func(cfg config.Config) *app.Application {
		t.Helper()
		auth := newAuth(cfg, &repos.User, logger)
		t.Cleanup(func() { _ = auth.ClosePlugins(); _ = auth.CloseSystems() })
		return &app.Application{Config: cfg, Logger: logger, DB: db, Repositories: repos, Auth: auth}
	}
	serverOf := func(a *app.Application) *fiber.App {
		t.Helper()
		server, err := newServer(a)
		if err != nil {
			t.Fatal(err)
		}
		return server
	}
	open := boot(cfg)
	server := serverOf(open)

	requests := 0
	send := func(server *fiber.App, method, path, cookie string, body object) (*http.Response, object) {
		t.Helper()
		raw, _ := json.Marshal(body)
		req := httptest.NewRequest(method, path, bytes.NewReader(raw))
		req.Header.Set("Content-Type", "application/json")
		// Another client each time, to stay clear of the rate limit.
		requests++
		req.Header.Set("X-Forwarded-For", fmt.Sprintf("10.1.%d.%d", requests/250, requests%250+1))
		if cookie != "" {
			req.Header.Set("Cookie", cookie)
		}
		resp, err := server.Test(req, fiber.TestConfig{Timeout: 30 * time.Second})
		if err != nil {
			t.Fatalf("%s %s: %v", method, path, err)
		}
		defer resp.Body.Close()
		var out object
		_ = json.NewDecoder(resp.Body).Decode(&out)
		return resp, out
	}

	// createUser adds a user with a password and a role, as existing data has.
	const password = "a-users-password"
	core := open.Auth.CoreServices()
	createUser := func(email string, set string) *authulamodels.User {
		t.Helper()
		ctx := context.Background()
		user, err := core.UserService.Create(ctx, "Existing", email, true, nil, nil)
		if err != nil {
			t.Fatal(err)
		}
		hash, err := core.PasswordService.Hash(password)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := core.AccountService.Create(ctx, user.ID, email, authulamodels.AuthProviderEmail.String(), &hash); err != nil {
			t.Fatal(err)
		}
		if _, err := db.Exec(`UPDATE public.users SET `+set+` WHERE id = $1`, user.ID); err != nil {
			t.Fatal(err)
		}
		return user
	}
	passwordSignIn := func(server *fiber.App, email string) (int, string) {
		t.Helper()
		resp, _ := send(server, http.MethodPost, "/v1/auth/email-password/sign-in", "", object{"email": email, "password": password})
		return resp.StatusCode, sessionCookie(resp)
	}

	// signIn goes through the provider and returns the callback's answer.
	signIn := func(server *fiber.App, email string, verified bool, callback, cookie string) *http.Response {
		t.Helper()
		target := "/v1/auth/oauth2/authorize/oidc?" + url.Values{"redirect_to": {adminApp + "/auth/callback"}}.Encode()
		resp, out := send(server, http.MethodGet, target, cookie, nil)
		authURL, err := url.Parse(fmt.Sprint(out["auth_url"]))
		if err != nil || resp.StatusCode != http.StatusOK {
			t.Fatalf("authorize: %d %v", resp.StatusCode, out)
		}
		query := authURL.Query()
		if query.Get("redirect_uri") != "http://localhost:8080/v1/auth/oauth2/callback/oidc" || query.Get("code_challenge_method") != "S256" {
			t.Fatalf("authorize URL = %s", authURL)
		}

		code := fmt.Sprintf("code-%d", requests)
		provider.challenges[code] = query.Get("code_challenge")
		provider.claims[code] = object{"sub": "sub-" + email, "email": email, "name": "From Provider", "email_verified": verified}
		for _, c := range resp.Cookies() {
			cookie += "; " + c.Name + "=" + c.Value
		}
		resp, _ = send(server, http.MethodGet, callback+"?"+url.Values{"code": {code}, "state": {query.Get("state")}}.Encode(), strings.TrimPrefix(cookie, "; "), nil)
		return resp
	}

	roleOf := func(email string) string {
		t.Helper()
		var role string
		_ = db.QueryRow(`SELECT coalesce((SELECT role_id::text FROM public.users WHERE email = $1), '')`, email).Scan(&role)
		return role
	}
	countOf := func(query string, args ...any) (n int) {
		t.Helper()
		if err := db.QueryRow(query, args...).Scan(&n); err != nil {
			t.Fatal(err)
		}
		return n
	}

	const callback = "/v1/auth/oauth2/callback/oidc"
	admin, super, plain := constant.RoleAdminID.String(), constant.RoleSuperAdminID.String(), constant.RoleUserID.String()

	accepted := func(name string, resp *http.Response, email, wantRole string) {
		t.Helper()
		cookie := sessionCookie(resp)
		if resp.StatusCode != http.StatusFound || resp.Header.Get("Location") != adminApp+"/auth/callback" || cookie == "" {
			t.Fatalf("%s: %d to %q, cookie %q", name, resp.StatusCode, resp.Header.Get("Location"), cookie)
		}
		if role := roleOf(email); role != wantRole {
			t.Fatalf("%s: role %q, want %q", name, role, wantRole)
		}
		// What the admin app does next: tokens, then the profile.
		resp, tokens := send(server, http.MethodPost, "/v1/auth/token", cookie, nil)
		if resp.StatusCode != http.StatusOK || tokens["access_token"] == nil {
			t.Fatalf("%s: token %d %v", name, resp.StatusCode, tokens)
		}
		resp, me := send(server, http.MethodGet, "/v1/users/me", cookie, nil)
		if data, _ := me["data"].(object); resp.StatusCode != http.StatusOK || data["email"] != email || data["role_id"] != wantRole {
			t.Fatalf("%s: me %d %v", name, resp.StatusCode, me)
		}
	}
	refused := func(name string, resp *http.Response) {
		t.Helper()
		if resp.StatusCode != http.StatusFound || resp.Header.Get("Location") != adminApp+"/auth/callback?error=no-access" || sessionCookie(resp) != "" {
			t.Fatalf("%s: %d to %q, cookies %v; want a refusal", name, resp.StatusCode, resp.Header.Get("Location"), resp.Cookies())
		}
	}

	if _, methods := send(server, http.MethodGet, "/v1/auth/methods", "", nil); methods["oidc"] != true || methods["password"] != true || methods["oidc_name"] != "Pocket ID" {
		t.Fatalf("methods = %v", methods)
	}

	accepted("a new user", signIn(server, "new@example.com", true, callback, ""), "new@example.com", admin)
	accepted("the same user again", signIn(server, "new@example.com", true, callback, ""), "new@example.com", admin)

	customer := createUser("customer@example.com", "is_active = true")
	if role := roleOf("customer@example.com"); role != plain {
		t.Fatalf("a customer starts as %q", role)
	}
	accepted("a customer", signIn(server, "customer@example.com", true, callback, ""), "customer@example.com", admin)
	if n := countOf(`SELECT count(*) FROM authula.accounts WHERE user_id = $1`, customer.ID); n != 2 {
		t.Fatalf("the customer has %d accounts, want email and oidc", n)
	}

	createUser("super@example.com", "role_id = '"+super+"'")
	accepted("a super user", signIn(server, "super@example.com", true, callback, ""), "super@example.com", super)

	// Refused users get no session, and keep the role they had.
	for state, set := range map[string]string{"blocked": "is_blocked = true", "inactive": "is_active = false", "deleted": "deleted_at = now()"} {
		email := state + "@example.com"
		user := createUser(email, set)
		refused(state, signIn(server, email, true, callback, ""))
		if n := countOf(`SELECT count(*) FROM authula.sessions WHERE user_id = $1`, user.ID); n != 0 || roleOf(email) != plain {
			t.Fatalf("%s: %d sessions, role %q", state, n, roleOf(email))
		}
	}

	// A user the sign-in created and the gate refused is gone from both tables.
	noTrace := func(name, email string) {
		t.Helper()
		if n := countOf(`SELECT (SELECT count(*) FROM authula.users WHERE email = $1) + (SELECT count(*) FROM public.users WHERE email = $1)`, email); n != 0 {
			t.Fatalf("%s: %d rows left", name, n)
		}
	}
	refused("unverified", signIn(server, "unverified@example.com", false, callback, ""))
	noTrace("unverified", "unverified@example.com")

	// An unverified address must not take over the account that has it.
	createUser("victim@example.com", "is_active = true")
	if resp := signIn(server, "victim@example.com", false, callback, ""); sessionCookie(resp) != "" || roleOf("victim@example.com") != plain {
		t.Fatalf("an unverified address signed in as its owner: %d", resp.StatusCode)
	}

	// A customer's session in the same browser is neither used nor linked.
	bystander := createUser("bystander@example.com", "is_active = true")
	_, bystanderCookie := passwordSignIn(server, "bystander@example.com")
	if bystanderCookie == "" {
		t.Fatal("the customer cannot sign in")
	}
	accepted("a browser with a customer's session", signIn(server, "colleague@example.com", true, callback, bystanderCookie), "colleague@example.com", admin)
	if n := countOf(`SELECT count(*) FROM authula.accounts WHERE user_id = $1`, bystander.ID); n != 1 || roleOf("bystander@example.com") != plain {
		t.Fatalf("the customer was linked: %d accounts, role %q", n, roleOf("bystander@example.com"))
	}

	for _, redirectTo := range []string{
		"https://evil.test/auth/callback", "http://localhost:3001.evil.test/", "http://localhost:3001@evil.test/", "//evil.test", "javascript:alert(1)",
	} {
		resp, out := send(server, http.MethodGet, "/v1/auth/oauth2/authorize/oidc?"+url.Values{"redirect_to": {redirectTo}}.Encode(), "", nil)
		if resp.StatusCode == http.StatusOK || out["auth_url"] != nil {
			t.Fatalf("redirect_to %q is accepted", redirectTo)
		}
	}
	// The web app's Google sign-in ends on WEB_URL, which is no CORS origin here.
	if resp, _ := send(server, http.MethodGet, "/v1/auth/oauth2/authorize/oidc?"+url.Values{"redirect_to": {cfg.App.WebURL + "/auth/callback?next=%2Fprofile"}}.Encode(), "", nil); resp.StatusCode != http.StatusOK {
		t.Fatalf("redirect_to WEB_URL: %d", resp.StatusCode)
	}

	// The strict settings: known users only, and no passwords for admins.
	strictCfg := cfg
	strictCfg.OIDC.AutoProvision, strictCfg.OIDC.DisablePasswordLogin = false, true
	strict := serverOf(boot(strictCfg))

	// Authula takes the provider name in any case; the gate must not be dodged.
	for _, path := range []string{callback, "/v1/auth/oauth2/callback/OIDC", "/v1/auth/oauth2/callback/oidc%20"} {
		resp := signIn(strict, "outsider@example.com", true, path, "")
		if sessionCookie(resp) != "" {
			t.Fatalf("%s: an outsider signed in", path)
		}
		noTrace(path, "outsider@example.com")
	}
	refused("an outsider", signIn(strict, "outsider@example.com", true, callback, ""))
	accepted("a known admin", signIn(strict, "new@example.com", true, callback, ""), "new@example.com", admin)

	if _, methods := send(strict, http.MethodGet, "/v1/auth/methods", "", nil); methods["password"] != false {
		t.Fatalf("methods = %v", methods)
	}
	for email, want := range map[string]int{
		"super@example.com": http.StatusUnauthorized, "customer@example.com": http.StatusUnauthorized, "bystander@example.com": http.StatusOK,
	} {
		if status, _ := passwordSignIn(strict, email); status != want {
			t.Fatalf("password sign-in of %s: %d, want %d", email, status, want)
		}
	}
	if status, _ := passwordSignIn(server, "super@example.com"); status != http.StatusOK {
		t.Fatalf("password sign-in of an admin by default: %d", status)
	}

	// An error while granting refuses the sign-in instead of letting it pass.
	if _, err := db.Exec(`ALTER TABLE public.users ADD CONSTRAINT test_no_admin CHECK (email <> 'broken@example.com' OR role_id <> '` + admin + `')`); err != nil {
		t.Fatal(err)
	}
	refused("a failed promotion", signIn(server, "broken@example.com", true, callback, ""))
}

// sessionCookie returns the session cookie an answer sets, or "".
func sessionCookie(resp *http.Response) string {
	for _, c := range resp.Cookies() {
		if c.Name == config.SessionCookieName && c.Value != "" {
			return c.Name + "=" + c.Value
		}
	}
	return ""
}
