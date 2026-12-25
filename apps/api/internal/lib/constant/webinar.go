package constant

// Values of webinar_log_attendances.type.
const (
	AttendanceMiniCourse = "MINI_COURSE"
	AttendancePrivate    = "PRIVATE"
)

// Accepted values of instructors.status and webinar_batches.type; the check
// constraints of migrations 000005 and 000006 list the same ones.
var (
	InstructorStatuses = []string{"LECTURER", "ASSISTANT"}
	WebinarBatchTypes  = []string{"PRIVATE", "EXPRESS", "EXCLUSIVE", "REGULAR"}
	AttendanceTypes    = []string{AttendanceMiniCourse, AttendancePrivate}
)

// Values of the webinar list's status filter.
const (
	WebinarActive   = "active"
	WebinarArchived = "archived"
)

// AppTimezone decides which webinars are "today".
const AppTimezone = "Asia/Jakarta"

// DefaultChainID is the chain of webinars that name none (Sepolia).
const DefaultChainID = "11155111"
