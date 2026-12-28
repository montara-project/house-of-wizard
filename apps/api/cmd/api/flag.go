package main

import (
	"errors"
	"flag"
	"fmt"
	"log"
	"net/netip"
	"net/url"
	"os"
	"slices"
	"strconv"
	"strings"
	"time"

	authulaenv "github.com/Authula/authula/env"

	"house-of-wizard/api/internal/config"
	"house-of-wizard/api/internal/seeders"
)

// Every flag defaults to its environment variable, so `make run` (which exports
// .env) and the container (which sets ENV) need no argument list; an explicit
// flag still wins over the environment.

func envString(key, fallback string) string {
	if v, ok := os.LookupEnv(key); ok {
		return v
	}
	return fallback
}

func envBool(key string, fallback bool) bool {
	v, ok := os.LookupEnv(key)
	if !ok || v == "" {
		return fallback
	}
	b, err := strconv.ParseBool(v)
	if err != nil {
		log.Fatalf("env %s: %q is not a boolean", key, v)
	}
	return b
}

func envInt(key string, fallback int) int {
	v, ok := os.LookupEnv(key)
	if !ok {
		return fallback
	}
	n, err := strconv.Atoi(v)
	if err != nil {
		log.Fatalf("env %s: %q is not an integer", key, v)
	}
	return n
}

func envDuration(key string, fallback time.Duration) time.Duration {
	v, ok := os.LookupEnv(key)
	if !ok {
		return fallback
	}
	d, err := time.ParseDuration(v)
	if err != nil {
		log.Fatalf("env %s: %q is not a duration", key, v)
	}
	return d
}

// minSecretLen is the shortest APP_SECRET accepted, 256 bits for HS256.
const minSecretLen = 32

func parseFlag(cfg *config.Config) {
	// App
	flag.StringVar(&cfg.App.Env, "env", envString("ENV", config.EnvProduction), "Environment: development, staging or production")
	flag.BoolVar(&cfg.App.Debug, "debug", envBool("DEBUG", false), "Debug mode (also enabled by DEBUG=true)")
	flag.IntVar(&cfg.App.Port, "port", envInt("PORT", 8080), "Port")
	flag.StringVar(&cfg.App.Name, "app-name", envString("APP_NAME", "house-of-wizard"), "App Name")
	flag.StringVar(&cfg.App.Secret, "app-secret", envString("APP_SECRET", ""), "App Secret")

	// CORS
	flag.StringVar(&cfg.App.CORSAllowedOrigins, "cors-allowed-origins", envString("CORS_ALLOWED_ORIGINS", ""), "Comma-separated browser origins allowed by CORS (empty disables CORS)")

	// Rate Limit
	flag.StringVar(&cfg.App.RateLimitExemptIPs, "rate-limit-exempt-ips", envString("RATE_LIMIT_EXEMPT_IPS", ""), "Comma-separated client IPs exempt from the rate limiter")

	// Trusted Proxies
	flag.StringVar(&cfg.App.TrustedProxies, "trusted-proxies", envString("TRUSTED_PROXIES", ""), "Comma-separated IPs/CIDRs trusted to supply X-Forwarded-For (e.g. the reverse proxy's address)")

	// Database
	flag.StringVar(&cfg.DB.DSN, "db-dsn", envString("DB_DSN", ""), "Database DSN")
	flag.IntVar(&cfg.DB.MaxOpenConns, "db-max-open-conns", envInt("DB_MAX_OPEN_CONNS", 25), "Database max open connections")
	flag.IntVar(&cfg.DB.MaxIdleConns, "db-max-idle-conns", envInt("DB_MAX_IDLE_CONNS", 25), "Database max idle connections")
	flag.DurationVar(&cfg.DB.MaxIdleTime, "db-max-idle-time", envDuration("DB_MAX_IDLE_TIME", 15*time.Minute), "Database max idle time")

	// Boot
	flag.BoolVar(&cfg.App.MigrateOnBoot, "migrate-on-boot", envBool("MIGRATE_ON_BOOT", false), "Apply embedded migrations before serving")
	flag.BoolVar(&cfg.App.SeedOnBoot, "seed-on-boot", envBool("SEED_ON_BOOT", false), "Run the idempotent seeders before serving")
	superUser := flag.String("super-user", envString("SUPER_USER", ""), "Super user seeded on boot, as email:password (required with seed-on-boot)")

	// Auth (Authula). The env names match the ones Authula itself reads.
	flag.StringVar(&cfg.Auth.BaseURL, "auth-base-url", envString("AUTH_BASE_URL", ""), "Public URL of this API, used in auth email links and OAuth callbacks (default http://localhost:<port>)")
	flag.StringVar(&cfg.Auth.EmailFrom, "email-from", envString("FROM_ADDRESS", ""), "Sender address for auth emails")
	flag.StringVar(&cfg.Auth.ResendAPIKey, "resend-api-key", envString("RESEND_API_KEY", ""), "Resend API key for auth emails")
	flag.StringVar(&cfg.Auth.GoogleClientID, "google-client-id", envString("GOOGLE_CLIENT_ID", ""), "Google OAuth client ID (empty disables Google sign-in)")
	flag.StringVar(&cfg.Auth.GoogleClientSecret, "google-client-secret", envString("GOOGLE_CLIENT_SECRET", ""), "Google OAuth client secret")

	// Admin single sign-on (OIDC)
	flag.StringVar(&cfg.OIDC.Issuer, "oidc-issuer", envString("OIDC_ISSUER", ""), "OIDC issuer URL for the admin app (empty disables OIDC sign-in)")
	flag.StringVar(&cfg.OIDC.ClientID, "oidc-client-id", envString("OIDC_CLIENT_ID", ""), "OIDC client ID")
	flag.StringVar(&cfg.OIDC.ClientSecret, "oidc-client-secret", envString("OIDC_CLIENT_SECRET", ""), "OIDC client secret")
	flag.StringVar(&cfg.OIDC.ProviderName, "oidc-provider-name", envString("OIDC_PROVIDER_NAME", ""), "Provider name on the sign-in button (default Pocket ID)")
	flag.BoolVar(&cfg.OIDC.AutoProvision, "oidc-auto-provision", envBool("OIDC_AUTO_PROVISION", true), "Create an admin for an OIDC sign-in that matches no user")
	flag.BoolVar(&cfg.OIDC.DisablePasswordLogin, "oidc-disable-password-login", envBool("OIDC_DISABLE_PASSWORD_LOGIN", false), "Refuse password sign-in for admins, leaving OIDC")

	// Payments (Midtrans)
	flag.StringVar(&cfg.App.WebURL, "web-url", envString("WEB_URL", "http://localhost:3000"), "Public URL of the web app, where a customer returns after paying")
	flag.StringVar(&cfg.Midtrans.ServerKey, "midtrans-server-key", envString("MIDTRANS_SERVER_KEY", ""), "Midtrans server key (empty disables payments)")
	flag.StringVar(&cfg.Midtrans.SnapURL, "midtrans-snap-url", envString("MIDTRANS_SNAP_URL", "https://app.sandbox.midtrans.com"), "Midtrans Snap origin")

	// Uploads (S3-compatible storage)
	flag.StringVar(&cfg.Storage.Endpoint, "storage-endpoint", envString("STORAGE_ENDPOINT", ""), "Endpoint of an S3-compatible service (empty uses AWS)")
	flag.StringVar(&cfg.Storage.Region, "storage-region", envString("STORAGE_REGION", "ap-southeast-1"), "Bucket region")
	flag.StringVar(&cfg.Storage.AccessKey, "storage-access-key", envString("STORAGE_ACCESS_KEY", ""), "Storage access key (empty disables uploads)")
	flag.StringVar(&cfg.Storage.SecretKey, "storage-secret-key", envString("STORAGE_SECRET_KEY", ""), "Storage secret key")
	flag.StringVar(&cfg.Storage.Bucket, "storage-bucket", envString("STORAGE_BUCKET_NAME", ""), "Bucket name")

	// Sentry
	flag.StringVar(&cfg.Sentry.Dsn, "sentry-dsn", envString("SENTRY_DSN", ""), "Sentry DSN")

	flag.Parse()

	// Cut at the first colon: an email has none, a password may.
	cfg.App.SuperUserEmail, cfg.App.SuperUserPassword, _ = strings.Cut(*superUser, ":")

	if cfg.Auth.BaseURL == "" {
		cfg.Auth.BaseURL = fmt.Sprintf("http://localhost:%d", cfg.App.Port)
	}

	if cfg.OIDC.ProviderName == "" {
		cfg.OIDC.ProviderName = "Pocket ID"
	}
	cfg.OIDC.Issuer = strings.TrimSuffix(cfg.OIDC.Issuer, "/")

	validateFlag(cfg)
}

func validateFlag(cfg *config.Config) {
	if !slices.Contains([]string{config.EnvDevelopment, config.EnvStaging, config.EnvProduction}, cfg.App.Env) {
		log.Fatalf("flag env must be development, staging or production, got %q", cfg.App.Env)
	}

	// Debug logging prints every Authula query with its values, password
	// hashes included.
	if cfg.App.Debug && cfg.App.Env == config.EnvProduction {
		log.Fatal("flag debug must not be enabled in production")
	}

	// Authula prefers this variable over the DSN it is given, which would
	// drop the search_path that keeps its tables in their own schema.
	if os.Getenv(authulaenv.EnvDatabaseURL) != "" {
		log.Fatalf("env %s must not be set: Authula uses db-dsn", authulaenv.EnvDatabaseURL)
	}

	if cfg.App.Port <= 0 || cfg.App.Port > 65535 {
		log.Fatalf("flag port must be between 1 and 65535, got %d", cfg.App.Port)
	}

	// The secret signs HS256 access tokens; a short one can be brute-forced.
	if len(cfg.App.Secret) < minSecretLen {
		log.Fatalf("flag app-secret must be at least %d characters (try: openssl rand -base64 32)", minSecretLen)
	}

	if cfg.DB.DSN == "" {
		log.Fatal("flag db-dsn must be provided")
	}

	if cfg.App.SeedOnBoot {
		if err := seeders.ValidateSuperUser(cfg.App.SuperUserEmail, cfg.App.SuperUserPassword); err != nil {
			log.Fatalf("flag super-user %v", err)
		}
	}

	// CORS entries feed fiber's origin allowlist, so each must be an origin
	// (scheme + host [+ port], no path) — never "*" alongside credentials.
	for _, origin := range splitCSV(cfg.App.CORSAllowedOrigins) {
		if !isOrigin(origin) {
			log.Fatalf("flag cors-allowed-origins: %q must be an origin like https://app.example.com", origin)
		}
	}

	// Paths are appended to these: Authula's email links and OAuth redirects,
	// the page a customer returns to, and Snap's endpoint.
	for name, value := range map[string]*string{
		"auth-base-url":     &cfg.Auth.BaseURL,
		"web-url":           &cfg.App.WebURL,
		"midtrans-snap-url": &cfg.Midtrans.SnapURL,
	} {
		if !isOrigin(*value) {
			log.Fatalf("flag %s: %q must be an origin like https://api.example.com", name, *value)
		}
		*value = strings.TrimSuffix(*value, "/")
	}

	// The email plugin refuses to start without a sender and a Resend key;
	// verification, password reset and magic-link sign-in all depend on it.
	if cfg.Auth.EmailFrom == "" {
		log.Fatal("flag email-from must be provided")
	}
	if cfg.Auth.ResendAPIKey == "" {
		log.Fatal("flag resend-api-key must be provided")
	}

	if (cfg.Auth.GoogleClientID == "") != (cfg.Auth.GoogleClientSecret == "") {
		log.Fatal("flags google-client-id and google-client-secret must be provided together")
	}

	if err := validateOIDC(cfg.OIDC); err != nil {
		log.Fatal(err)
	}

	// Entries feed fiber.TrustProxyConfig.Proxies — a malformed one panics in
	// fiber.New, so reject it here with a readable flag error.
	for _, p := range splitCSV(cfg.App.TrustedProxies) {
		if _, err := netip.ParseAddr(p); err != nil {
			if _, err := netip.ParsePrefix(p); err != nil {
				log.Fatalf("flag trusted-proxies: %q is not an IP address or CIDR", p)
			}
		}
	}
}

// validateOIDC checks the settings of the admin single sign-on.
func validateOIDC(cfg config.ConfigOIDC) error {
	configured := cfg.Issuer != ""
	if configured != (cfg.ClientID != "") || configured != (cfg.ClientSecret != "") {
		return errors.New("flags oidc-issuer, oidc-client-id and oidc-client-secret must be provided together")
	}
	if configured && !isSecureURL(cfg.Issuer) {
		return fmt.Errorf("flag oidc-issuer: %q must be an https URL like https://id.example.com", cfg.Issuer)
	}
	// Otherwise no admin could sign in.
	if cfg.DisablePasswordLogin && !configured {
		return errors.New("flag oidc-disable-password-login needs oidc-issuer")
	}
	return nil
}

// isOrigin reports whether s is a scheme and host without a path.
func isOrigin(s string) bool {
	u, err := url.Parse(s)
	return err == nil && (u.Scheme == "http" || u.Scheme == "https") && u.Host != "" && (u.Path == "" || u.Path == "/")
}

// splitCSV splits a comma-separated list, trimming spaces and dropping empty
// entries so an unset or blank value yields no elements.
func splitCSV(s string) []string {
	var out []string
	for _, part := range strings.Split(s, ",") {
		if part = strings.TrimSpace(part); part != "" {
			out = append(out, part)
		}
	}
	return out
}
