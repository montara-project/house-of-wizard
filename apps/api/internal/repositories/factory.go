package repositories

import "database/sql"

type Repositories struct {
	Analytics                AnalyticsRepository
	Category                 CategoryRepository
	Instructor               InstructorRepository
	Role                     RoleRepository
	Transaction              TransactionRepository
	Upload                   UploadRepository
	User                     UserRepository
	Webinar                  WebinarRepository
	WebinarAttendance        WebinarAttendanceRepository
	WebinarBatch             WebinarBatchRepository
	WebinarEnroll            WebinarEnrollRepository
	WebinarInvoiceMember     WebinarInvoiceMemberRepository
	WebinarLogAttendance     WebinarLogAttendanceRepository
	WebinarPrivate           WebinarPrivateRepository
	WebinarPrivateAttendance WebinarPrivateAttendanceRepository
	WebinarPrivateEnroll     WebinarPrivateEnrollRepository
	WebinarPrivateMember     WebinarPrivateMemberRepository
	WebinarPrivatePlan       WebinarPrivatePlanRepository
}

// New builds every repository over db.
func New(db *sql.DB) Repositories {
	base := BaseRepository{DB: db}

	return Repositories{
		Analytics:                AnalyticsRepository{base},
		Category:                 newCategoryRepository(base),
		Instructor:               newInstructorRepository(base),
		Role:                     newRoleRepository(base),
		Transaction:              newTransactionRepository(base),
		Upload:                   newUploadRepository(base),
		User:                     newUserRepository(base),
		Webinar:                  newWebinarRepository(base),
		WebinarAttendance:        newWebinarAttendanceRepository(base),
		WebinarBatch:             newWebinarBatchRepository(base),
		WebinarEnroll:            newWebinarEnrollRepository(base),
		WebinarInvoiceMember:     newWebinarInvoiceMemberRepository(base),
		WebinarLogAttendance:     newWebinarLogAttendanceRepository(base),
		WebinarPrivate:           newWebinarPrivateRepository(base),
		WebinarPrivateAttendance: newWebinarPrivateAttendanceRepository(base),
		WebinarPrivateEnroll:     newWebinarPrivateEnrollRepository(base),
		WebinarPrivateMember:     newWebinarPrivateMemberRepository(base),
		WebinarPrivatePlan:       newWebinarPrivatePlanRepository(base),
	}
}
