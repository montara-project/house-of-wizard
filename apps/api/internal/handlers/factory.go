package handlers

import "house-of-wizard/api/internal/app"

type Handlers struct {
	Analytics                *analyticsHandler
	Category                 *categories
	Health                   *healthHandler
	Instructor               *instructors
	Invoice                  *invoiceHandler
	Role                     *roleHandler
	Transaction              *transactionHandler
	Upload                   *uploadHandler
	User                     *userHandler
	Webinar                  *webinarHandler
	WebinarAttendance        *webinarAttendanceHandler
	WebinarBatch             *webinarBatchHandler
	WebinarEnroll            *webinarEnrolls
	WebinarLogAttendance     *webinarLogAttendanceHandler
	WebinarPrivate           *webinarPrivateHandler
	WebinarPrivateAttendance *webinarPrivateAttendanceHandler
	WebinarPrivateEnroll     *privateEnrolls
	WebinarPrivateMember     *privateMembers
	WebinarPrivatePlan       *webinarPrivatePlanHandler
}

func New(app *app.Application) *Handlers {
	return &Handlers{
		Analytics:                &analyticsHandler{app: app},
		Category:                 newCategories(app),
		Health:                   &healthHandler{app: app},
		Instructor:               newInstructors(app),
		Invoice:                  newInvoiceHandler(app),
		Role:                     newRoleHandler(app),
		Transaction:              newTransactionHandler(app),
		Upload:                   newUploadHandler(app),
		User:                     newUserHandler(app),
		Webinar:                  newWebinarHandler(app),
		WebinarAttendance:        newWebinarAttendanceHandler(app),
		WebinarBatch:             newWebinarBatchHandler(app),
		WebinarEnroll:            newWebinarEnrolls(app),
		WebinarLogAttendance:     newWebinarLogAttendanceHandler(app),
		WebinarPrivate:           newWebinarPrivateHandler(app),
		WebinarPrivateAttendance: newWebinarPrivateAttendanceHandler(app),
		WebinarPrivateEnroll:     newPrivateEnrolls(app),
		WebinarPrivateMember:     newPrivateMembers(app),
		WebinarPrivatePlan:       newWebinarPrivatePlanHandler(app),
	}
}
