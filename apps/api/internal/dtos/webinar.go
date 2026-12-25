package dtos

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"

	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/lib/validator"
)

type InstructorBody struct {
	UserID           uuid.UUID `json:"user_id"`
	Status           string    `json:"status"`
	Bio              string    `json:"bio"`
	Image            *string   `json:"image"`
	IsActive         bool      `json:"is_active"`
	IsVerified       bool      `json:"is_verified"`
	Balance          int64     `json:"balance"`
	TotalWithdraw    int64     `json:"total_withdraw"`
	TotalWithdrawFee int64     `json:"total_withdraw_fee"`
}

// Validate requires user_id on update too, where it is ignored: an instructor
// stays the same person.
func (dto InstructorBody) Validate(v *validator.MapValidator) {
	v.Field("user_id").Required().UUID()
	v.Field("status").Required().OneOf(constant.InstructorStatuses...)
	v.Field("bio").Required().String().MaxLen(maxTextLen)
	v.Field("image").MaxLen(maxURLLen).HTTPURL()
	v.Field("is_active").Required().Bool()
	v.Field("is_verified").Bool()
	v.Field("balance").Integer(0)
	v.Field("total_withdraw").Integer(0)
	v.Field("total_withdraw_fee").Integer(0)
}

// Period is the start and end shared by everything that is scheduled.
type Period struct {
	StartDate time.Time `json:"start_date"`
	EndDate   time.Time `json:"end_date"`
}

func (dto Period) validate(v *validator.MapValidator) {
	v.Field("start_date").Required().Time()
	v.Field("end_date").Required().Time()
}

type WebinarBody struct {
	Period
	Title        string    `json:"title"`
	Description  *string   `json:"description"`
	Speakers     string    `json:"speakers"`
	CategoryID   uuid.UUID `json:"category_id"`
	WebinarURL   *string   `json:"webinar_url"`
	RecordingURL *string   `json:"recording_url"`
	IpfsCID      *string   `json:"ipfs_cid"`
	IsActive     bool      `json:"is_active"`
	IsPremium    bool      `json:"is_premium"`
	ChainID      string    `json:"chain_id"`
}

func (dto WebinarBody) Validate(v *validator.MapValidator) {
	dto.Period.validate(v)
	v.Field("title").Required().String().MaxLen(255)
	v.Field("description").String().MaxLen(maxTextLen)
	v.Field("speakers").Required().String().MaxLen(255)
	v.Field("category_id").Required().UUID()
	v.Field("webinar_url").MaxLen(maxURLLen).HTTPURL()
	v.Field("recording_url").MaxLen(maxURLLen).HTTPURL()
	v.Field("ipfs_cid").String().MaxLen(255)
	v.Field("is_active").Bool()
	v.Field("is_premium").Bool()
	v.Field("chain_id").Regex(`^\d{1,20}$`)
}

type WebinarEnrollBody struct {
	UserID    uuid.UUID  `json:"user_id"`
	WebinarID uuid.UUID  `json:"webinar_id"`
	ExpiredAt *time.Time `json:"expired_at"`
}

func (dto WebinarEnrollBody) Validate(v *validator.MapValidator) {
	v.Field("user_id").Required().UUID()
	v.Field("webinar_id").Required().UUID()
	v.Field("expired_at").Time()
}

// AttendBody records the caller's own attendance: the user comes from the
// session and the time from the server.
type AttendBody struct {
	WebinarID     uuid.UUID       `json:"webinar_id"`
	Fullname      string          `json:"fullname"`
	WalletAddress *string         `json:"wallet_address"`
	Metadata      json.RawMessage `json:"metadata"`
}

func (dto AttendBody) Validate(v *validator.MapValidator) {
	v.Field("webinar_id").Required().UUID()
	v.Field("fullname").Required().String().MaxLen(maxFullnameLen)
	v.Field("wallet_address").String().MaxLen(100)
	v.Field("metadata").Object()
}

// WebinarAttendanceBody is an admin's correction of a recorded attendance.
type WebinarAttendanceBody struct {
	AttendBody
	CheckIn time.Time `json:"check_in"`
}

func (dto WebinarAttendanceBody) Validate(v *validator.MapValidator) {
	dto.AttendBody.Validate(v)
	v.Field("check_in").Required().Time()
}

type AttendedWebinarBody struct {
	Period
	Title      string `json:"title"`
	Instructor string `json:"instructor"`
	Category   string `json:"category"`
}

type WebinarLogAttendanceBody struct {
	UserID       uuid.UUID           `json:"user_id"`
	AttendanceAt time.Time           `json:"attendance_at"`
	Type         string              `json:"type"`
	Webinar      AttendedWebinarBody `json:"webinar"`
}

func (dto WebinarLogAttendanceBody) Validate(v *validator.MapValidator) {
	v.Field("user_id").Required().UUID()
	v.Field("attendance_at").Required().Time()
	v.Field("type").Required().OneOf(constant.AttendanceTypes...)
	v.Field("webinar").Required().Object()
}
