package main

import (
	fiberadapter "github.com/Authula/authula/adapters/fiber"
	"github.com/gofiber/fiber/v3"

	"house-of-wizard/api/internal/app"
	"house-of-wizard/api/internal/config"
	"house-of-wizard/api/internal/handlers"
	"house-of-wizard/api/internal/middlewares"
)

// Per-IP request budgets per minute: tight on the auth routes, loose on the
// rest of the API.
const (
	authRateLimit = 30
	apiRateLimit  = 120
)

func routes(r *fiber.App, app *app.Application) {
	h := handlers.New(app)
	m := middlewares.New(app)

	r.Get("/", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{
			"message": "Hello, World!",
		})
	})
	r.Get("/health", h.Health.Check)

	// Authula: email & password, Google OAuth2 and magic-link sign-in,
	// plus GET /me and POST /sign-out, all under authBasePath. The limiter
	// guards password guessing and sign-in/reset email flooding.
	r.Use(authBasePath,
		middlewares.RateLimit(authRateLimit, app.Config.App.Env == config.EnvDevelopment, splitCSV(app.Config.App.RateLimitExemptIPs)),
		fiberadapter.New(fiberadapter.Config{Handler: app.Auth.Handler()}),
	)

	exemptLoopback := app.Config.App.Env == config.EnvDevelopment
	exemptIPs := splitCSV(app.Config.App.RateLimitExemptIPs)

	// Outside the limiter: Midtrans sends every notification from a few
	// addresses, and one refused as a flood would leave a payment unconfirmed.
	// The signature check, a single hash, comes before any query.
	r.Post("/v1/payments/midtrans/notification", h.Transaction.Notify)

	// ponytail: the limiters count in memory, so each replica has its own
	// budget; give them shared storage once there is more than one instance.
	v1 := r.Group("/v1", middlewares.RateLimit(apiRateLimit, exemptLoopback, exemptIPs))

	// Writes need an admin unless a route says otherwise. Idempotency comes last,
	// after the caller is known, and replays a repeated write instead of applying
	// it twice (see middlewares.Idempotency). One guard serves every write route:
	// its keys are already scoped per route, and a shared cache means a single
	// in-memory store instead of one per route.
	idempotent := middlewares.Idempotency()

	// Fiber matches in order, so fixed paths come before "/:id".
	admin := func(r fiber.Router, method, path string, handler fiber.Handler) {
		r.Add([]string{method}, path, m.Authorization, m.Admin, idempotent, handler)
	}
	adminReads := func(r fiber.Router, h reader) {
		admin(r, fiber.MethodGet, "/", h.List)
		admin(r, fiber.MethodGet, "/:id", h.Get)
	}
	adminRemovals := func(r fiber.Router, h remover) {
		admin(r, fiber.MethodPut, "/:id/restore", h.Restore)
		admin(r, fiber.MethodDelete, "/:id", h.Delete)
		admin(r, fiber.MethodDelete, "/:id/force", h.DeletePermanently)
	}
	adminWrites := func(r fiber.Router, h writer) {
		admin(r, fiber.MethodPost, "/", h.Create)
		admin(r, fiber.MethodPut, "/:id", h.Update)
		adminRemovals(r, h)
	}

	users := v1.Group("/users")
	users.Get("/me", m.Authorization, h.User.Me)
	users.Put("/me", m.Authorization, h.User.UpdateMe)
	users.Put("/me/password", m.Authorization, h.User.ChangePassword)
	adminReads(users, h.User)
	adminWrites(users, h.User)

	roles := v1.Group("/roles")
	adminReads(roles, h.Role)
	adminWrites(roles, h.Role)

	v1.Get("/sessions", m.Authorization, h.User.Sessions)
	v1.Get("/account-providers", m.Authorization, h.User.AccountProviders)

	uploads := v1.Group("/uploads")
	adminReads(uploads, h.Upload)
	admin(uploads, fiber.MethodPost, "/", h.Upload.Create)
	adminRemovals(uploads, h.Upload)

	categories := v1.Group("/categories")
	categories.Get("/", h.Category.List)
	categories.Get("/:id", h.Category.Get)
	adminWrites(categories, h.Category)

	instructors := v1.Group("/instructors")
	adminReads(instructors, h.Instructor)
	adminWrites(instructors, h.Instructor)

	webinars := v1.Group("/webinars")
	webinars.Get("/", h.Webinar.List)
	webinars.Get("/live", h.Webinar.Live)
	webinars.Get("/latest", h.Webinar.Latest)
	webinars.Get("/me/:slug", h.Webinar.GetBySlug)
	webinars.Get("/:id", h.Webinar.Get)
	adminWrites(webinars, h.Webinar)

	attendances := v1.Group("/webinars-attendances")
	attendances.Get("/me", m.Authorization, h.WebinarAttendance.ListMine)
	attendances.Get("/me/latest", m.Authorization, h.WebinarAttendance.MyLatest)
	attendances.Get("/me/:slug", m.Authorization, h.WebinarAttendance.MineBySlug)
	attendances.Post("/", m.Authorization, idempotent, h.WebinarAttendance.Create)
	admin(attendances, fiber.MethodGet, "/latest", h.WebinarAttendance.LatestByWallet)
	adminReads(attendances, h.WebinarAttendance)
	admin(attendances, fiber.MethodPut, "/:id", h.WebinarAttendance.Update)
	adminRemovals(attendances, h.WebinarAttendance)

	logs := v1.Group("/webinars-attendances-logs")
	logs.Get("/me", m.Authorization, h.WebinarLogAttendance.ListMine)
	admin(logs, fiber.MethodPost, "/sync", h.WebinarLogAttendance.Sync)
	adminReads(logs, h.WebinarLogAttendance)
	adminWrites(logs, h.WebinarLogAttendance)

	enrolls := v1.Group("/webinars-enrolls")
	adminReads(enrolls, h.WebinarEnroll)
	adminWrites(enrolls, h.WebinarEnroll)

	batches := v1.Group("/webinars-privates-batches")
	batches.Get("/active", h.WebinarBatch.Active)
	adminReads(batches, h.WebinarBatch)
	adminWrites(batches, h.WebinarBatch)

	plans := v1.Group("/webinars-privates-plans")
	plans.Get("/active", h.WebinarPrivatePlan.Active)
	plans.Get("/transaction/:id", m.Authorization, h.WebinarPrivatePlan.ByTransaction)
	adminReads(plans, h.WebinarPrivatePlan)
	adminWrites(plans, h.WebinarPrivatePlan)

	members := v1.Group("/webinars-privates-members")
	adminReads(members, h.WebinarPrivateMember)
	adminWrites(members, h.WebinarPrivateMember)

	invoices := v1.Group("/webinars-privates-members-invoices")
	adminReads(invoices, h.Invoice)
	adminRemovals(invoices, h.Invoice)

	privateAttendances := v1.Group("/webinars-privates-attendances")
	privateAttendances.Get("/me", m.Authorization, h.WebinarPrivateAttendance.ListMine)
	privateAttendances.Get("/me/:slug", m.Authorization, h.WebinarPrivateAttendance.MineBySlug)
	privateAttendances.Post("/", m.Authorization, idempotent, h.WebinarPrivateAttendance.Create)
	adminReads(privateAttendances, h.WebinarPrivateAttendance)
	admin(privateAttendances, fiber.MethodPut, "/:id", h.WebinarPrivateAttendance.Update)
	adminRemovals(privateAttendances, h.WebinarPrivateAttendance)

	privateEnrolls := v1.Group("/webinars-privates-enrolls")
	adminReads(privateEnrolls, h.WebinarPrivateEnroll)
	adminWrites(privateEnrolls, h.WebinarPrivateEnroll)

	privates := v1.Group("/webinars-privates")
	privates.Get("/live", m.Authorization, h.WebinarPrivate.Live)
	adminReads(privates, h.WebinarPrivate)
	adminWrites(privates, h.WebinarPrivate)

	transactions := v1.Group("/transactions")
	transactions.Get("/", m.Authorization, h.Transaction.List)
	transactions.Get("/:id", m.Authorization, h.Transaction.Get)
	transactions.Post("/", m.Authorization, idempotent, h.Transaction.Create)
	adminRemovals(transactions, h.Transaction)

	admin(v1, fiber.MethodGet, "/analytics/overview", h.Analytics.Overview)
}

// The endpoints a resource can share (see handlers.crud).
type (
	reader interface {
		List(fiber.Ctx) error
		Get(fiber.Ctx) error
	}
	remover interface {
		Restore(fiber.Ctx) error
		Delete(fiber.Ctx) error
		DeletePermanently(fiber.Ctx) error
	}
	writer interface {
		remover
		Create(fiber.Ctx) error
		Update(fiber.Ctx) error
	}
)
