package dtos

import (
	"time"

	"github.com/google/uuid"

	"house-of-wizard/api/internal/lib/constant"
	"house-of-wizard/api/internal/lib/validator"
)

type WebinarBatchBody struct {
	Period
	InstructorID uuid.UUID  `json:"instructor_id"`
	AssistantID  *uuid.UUID `json:"assistant_id"`
	Name         string     `json:"name"`
	Batch        int        `json:"batch"`
	Type         string     `json:"type"`
	Duration     string     `json:"duration"`
	IsActive     bool       `json:"is_active"`
}

func (dto WebinarBatchBody) Validate(v *validator.MapValidator) {
	dto.Period.validate(v)
	v.Field("instructor_id").Required().UUID()
	v.Field("assistant_id").UUID()
	v.Field("name").Required().String().MaxLen(255)
	v.Field("batch").Required().Integer(1)
	v.Field("type").Required().OneOf(constant.WebinarBatchTypes...)
	v.Field("duration").Required().String().MaxLen(100)
	v.Field("is_active").Bool()
}

type WebinarPrivateBody struct {
	Period
	WebinarBatchID  uuid.UUID `json:"webinar_batch_id"`
	InstructorID    uuid.UUID `json:"instructor_id"`
	CategoryID      uuid.UUID `json:"category_id"`
	Title           string    `json:"title"`
	Description     *string   `json:"description"`
	WebinarURL      *string   `json:"webinar_url"`
	RecordingURL    *string   `json:"recording_url"`
	RecordingPrice  int64     `json:"recording_price"`
	RecordingPeriod *string   `json:"recording_period"`
	IsActive        bool      `json:"is_active"`
	IsPractice      bool      `json:"is_practice"`
	ChainID         string    `json:"chain_id"`
}

func (dto WebinarPrivateBody) Validate(v *validator.MapValidator) {
	dto.Period.validate(v)
	v.Field("webinar_batch_id").Required().UUID()
	v.Field("instructor_id").Required().UUID()
	v.Field("category_id").Required().UUID()
	v.Field("title").Required().String().MaxLen(255)
	v.Field("description").String().MaxLen(maxTextLen)
	v.Field("webinar_url").MaxLen(maxURLLen).HTTPURL()
	v.Field("recording_url").MaxLen(maxURLLen).HTTPURL()
	v.Field("recording_price").Required().Integer(0)
	v.Field("recording_period").String().MaxLen(100)
	v.Field("is_active").Bool()
	v.Field("is_practice").Bool()
	v.Field("chain_id").Regex(`^\d{1,20}$`)
}

type PlanFeatureBody struct {
	Text string `json:"text"`
}

type WebinarPrivatePlanBody struct {
	WebinarBatchID uuid.UUID         `json:"webinar_batch_id"`
	Title          string            `json:"title"`
	Description    string            `json:"description"`
	Discount       int64             `json:"discount"`
	BasePrice      int64             `json:"base_price"`
	SellingPrice   int64             `json:"selling_price"`
	Features       []PlanFeatureBody `json:"features"`
	IsActive       bool              `json:"is_active"`
}

func (dto WebinarPrivatePlanBody) Validate(v *validator.MapValidator) {
	v.Field("webinar_batch_id").Required().UUID()
	v.Field("title").Required().String().MaxLen(255)
	v.Field("description").Required().String().MaxLen(maxTextLen)
	v.Field("discount").Integer(0)
	v.Field("base_price").Required().Integer(0)
	v.Field("selling_price").Required().Integer(0)
	v.Field("features").Required().Each("must list at least one feature with a text", func(item any) bool {
		feature, _ := item.(map[string]any)
		text, ok := feature["text"].(string)
		return ok && text != "" && len(text) <= 500
	})
	v.Field("is_active").Bool()
}

type WebinarPrivateMemberBody struct {
	UserID           uuid.UUID  `json:"user_id"`
	WebinarBatchID   uuid.UUID  `json:"webinar_batch_id"`
	WebinarPrivateID *uuid.UUID `json:"webinar_private_id"`
	CertificateURL   *string    `json:"certificate_url"`
	StartDate        time.Time  `json:"start_date"`
	EndDate          *time.Time `json:"end_date"`
	IsAlumni         bool       `json:"is_alumni"`
}

func (dto WebinarPrivateMemberBody) Validate(v *validator.MapValidator) {
	v.Field("user_id").Required().UUID()
	v.Field("webinar_batch_id").Required().UUID()
	v.Field("webinar_private_id").UUID()
	v.Field("certificate_url").MaxLen(maxURLLen).HTTPURL()
	v.Field("start_date").Required().Time()
	v.Field("end_date").Time()
	v.Field("is_alumni").Bool()
}

// AttendPrivateBody records the caller's own attendance of a session.
type AttendPrivateBody struct {
	WebinarPrivateID uuid.UUID `json:"webinar_private_id"`
}

func (dto AttendPrivateBody) Validate(v *validator.MapValidator) {
	v.Field("webinar_private_id").Required().UUID()
}

// WebinarPrivateAttendanceBody is an admin's correction of an attendance.
type WebinarPrivateAttendanceBody struct {
	WebinarPrivateMemberID uuid.UUID `json:"webinar_private_member_id"`
	WebinarPrivateID       uuid.UUID `json:"webinar_private_id"`
	IsAttendance           bool      `json:"is_attendance"`
	AttendanceDate         time.Time `json:"attendance_date"`
}

func (dto WebinarPrivateAttendanceBody) Validate(v *validator.MapValidator) {
	v.Field("webinar_private_member_id").Required().UUID()
	v.Field("webinar_private_id").Required().UUID()
	v.Field("is_attendance").Required().Bool()
	v.Field("attendance_date").Required().Time()
}

type WebinarPrivateEnrollBody struct {
	WebinarPrivateMemberID uuid.UUID `json:"webinar_private_member_id"`
	WebinarPrivateID       uuid.UUID `json:"webinar_private_id"`
	ExpiresAt              time.Time `json:"expires_at"`
}

func (dto WebinarPrivateEnrollBody) Validate(v *validator.MapValidator) {
	v.Field("webinar_private_member_id").Required().UUID()
	v.Field("webinar_private_id").Required().UUID()
	v.Field("expires_at").Required().Time()
}
