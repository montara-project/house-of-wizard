package config

import "time"

// Accepted App.Env values. Only EnvDevelopment enables development-only
// behaviour: the loopback rate-limit exemption and session cookies without
// Secure. The default is EnvProduction, so forgetting ENV fails safe.
const (
	EnvDevelopment = "development"
	EnvStaging     = "staging"
	EnvProduction  = "production"
)

// SessionCookieName is the cookie Authula issues on sign-in; the API's
// authorization middleware reads the same cookie.
const SessionCookieName = "authula.session_token"

type Config struct {
	App      ConfigApp
	DB       ConfigDB
	Auth     ConfigAuth
	OIDC     ConfigOIDC
	Midtrans ConfigMidtrans
	Storage  ConfigStorage
	Sentry   ConfigSentry
}

// ConfigMidtrans configures payments; an empty ServerKey disables them.
type ConfigMidtrans struct {
	ServerKey string
	SnapURL   string
}

// ConfigStorage configures the S3-compatible bucket of uploads; empty
// credentials disable them.
type ConfigStorage struct {
	Endpoint  string
	Region    string
	AccessKey string
	SecretKey string
	Bucket    string
}

// ConfigAuth configures the embedded Authula server.
type ConfigAuth struct {
	BaseURL            string
	EmailFrom          string
	ResendAPIKey       string
	GoogleClientID     string
	GoogleClientSecret string
}

// ConfigOIDC configures single sign-on for the admin app; an empty Issuer
// disables it.
type ConfigOIDC struct {
	Issuer       string
	ClientID     string
	ClientSecret string
	// ProviderName is the label of the sign-in button.
	ProviderName string
	// AutoProvision creates an admin for a sign-in that matches no user.
	AutoProvision bool
	// DisablePasswordLogin refuses the password of admins, not of customers.
	DisablePasswordLogin bool

	// The provider's endpoints, discovered from the issuer on boot.
	AuthURL     string
	TokenURL    string
	UserInfoURL string
}

// Enabled reports whether OIDC sign-in works: it is configured, and the
// provider answered on boot.
func (c ConfigOIDC) Enabled() bool { return c.AuthURL != "" }

type ConfigApp struct {
	Env                string
	Debug              bool
	Port               int
	Name               string
	Secret             string
	MigrateOnBoot      bool
	SeedOnBoot         bool
	SuperUserEmail     string
	SuperUserPassword  string
	CORSAllowedOrigins string
	RateLimitExemptIPs string
	TrustedProxies     string
	// WebURL is the public site, where Midtrans returns the customer to.
	WebURL string
}

type ConfigDB struct {
	DSN          string
	MaxOpenConns int
	MaxIdleConns int
	MaxIdleTime  time.Duration
}

type ConfigSentry struct {
	Dsn string
}
