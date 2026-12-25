package models

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

// WebinarBatch is one cohort of the paid program.
type WebinarBatch struct {
	Base
	SoftDelete
	InstructorID uuid.UUID      `db:"instructor_id" json:"instructor_id"`
	AssistantID  *uuid.UUID     `db:"assistant_id" json:"assistant_id"`
	Name         string         `db:"name" json:"name"`
	Batch        int            `db:"batch" json:"batch"`
	Type         string         `db:"type" json:"type"`
	StartDate    time.Time      `db:"start_date" json:"start_date"`
	EndDate      time.Time      `db:"end_date" json:"end_date"`
	Duration     string         `db:"duration" json:"duration"`
	IsActive     bool           `db:"is_active" json:"is_active"`
	Instructor   *InstructorRef `db:"-" json:"instructor,omitempty"`
	Assistant    *InstructorRef `db:"-" json:"assistant,omitempty"`
}

// WebinarPrivate is one session of a batch, called "course" in the admin UI.
type WebinarPrivate struct {
	Base
	SoftDelete
	WebinarBatchID  uuid.UUID      `db:"webinar_batch_id" json:"webinar_batch_id"`
	InstructorID    uuid.UUID      `db:"instructor_id" json:"instructor_id"`
	Title           string         `db:"title" json:"title"`
	Slug            string         `db:"slug" json:"slug"`
	Description     *string        `db:"description" json:"description"`
	CategoryID      uuid.UUID      `db:"category_id" json:"category_id"`
	StartDate       time.Time      `db:"start_date" json:"start_date"`
	EndDate         time.Time      `db:"end_date" json:"end_date"`
	WebinarURL      *string        `db:"webinar_url" json:"webinar_url"`
	RecordingURL    *string        `db:"recording_url" json:"recording_url"`
	RecordingPrice  int64          `db:"recording_price" json:"recording_price"`
	RecordingPeriod *string        `db:"recording_period" json:"recording_period"`
	IsActive        bool           `db:"is_active" json:"is_active"`
	IsPractice      bool           `db:"is_practice" json:"is_practice"`
	ChainID         string         `db:"chain_id" json:"chain_id"`
	WebinarBatch    *WebinarBatch  `db:"-" json:"webinar_batch,omitempty"`
	Instructor      *InstructorRef `db:"-" json:"instructor,omitempty"`
	Category        *Category      `db:"-" json:"category,omitempty"`
}

type PlanFeature struct {
	Text string `json:"text"`
}

// WebinarPrivatePlan is what a customer buys: access to one batch.
type WebinarPrivatePlan struct {
	Base
	SoftDelete
	WebinarBatchID uuid.UUID     `db:"webinar_batch_id" json:"webinar_batch_id"`
	Title          string        `db:"title" json:"title"`
	Description    string        `db:"description" json:"description"`
	Discount       int64         `db:"discount" json:"discount"`
	BasePrice      int64         `db:"base_price" json:"base_price"`
	SellingPrice   int64         `db:"selling_price" json:"selling_price"`
	Features       []PlanFeature `db:"features" json:"features"`
	IsActive       bool          `db:"is_active" json:"is_active"`
	WebinarBatch   *WebinarBatch `db:"-" json:"webinar_batch,omitempty"`
}

type WebinarPrivateMember struct {
	Base
	SoftDelete
	UserID           uuid.UUID       `db:"user_id" json:"user_id"`
	WebinarBatchID   uuid.UUID       `db:"webinar_batch_id" json:"webinar_batch_id"`
	WebinarPrivateID *uuid.UUID      `db:"webinar_private_id" json:"webinar_private_id"`
	CertificateURL   *string         `db:"certificate_url" json:"certificate_url"`
	StartDate        time.Time       `db:"start_date" json:"start_date"`
	EndDate          *time.Time      `db:"end_date" json:"end_date"`
	IsAlumni         bool            `db:"is_alumni" json:"is_alumni"`
	User             *UserRef        `db:"-" json:"user,omitempty"`
	WebinarBatch     *WebinarBatch   `db:"-" json:"webinar_batch,omitempty"`
	WebinarPrivate   *WebinarPrivate `db:"-" json:"webinar_private,omitempty"`
}

type WebinarPrivateAttendance struct {
	Base
	SoftDelete
	WebinarPrivateMemberID uuid.UUID             `db:"webinar_private_member_id" json:"webinar_private_member_id"`
	WebinarPrivateID       *uuid.UUID            `db:"webinar_private_id" json:"webinar_private_id"`
	IsAttendance           bool                  `db:"is_attendance" json:"is_attendance"`
	AttendanceDate         time.Time             `db:"attendance_date" json:"attendance_date"`
	WebinarPrivateMember   *WebinarPrivateMember `db:"-" json:"webinar_private_member,omitempty"`
	WebinarPrivate         *WebinarPrivate       `db:"-" json:"webinar_private,omitempty"`
}

type WebinarPrivateEnroll struct {
	Base
	SoftDelete
	WebinarPrivateMemberID uuid.UUID             `db:"webinar_private_member_id" json:"webinar_private_member_id"`
	WebinarPrivateID       uuid.UUID             `db:"webinar_private_id" json:"webinar_private_id"`
	ExpiresAt              time.Time             `db:"expires_at" json:"expires_at"`
	WebinarPrivateMember   *WebinarPrivateMember `db:"-" json:"webinar_private_member,omitempty"`
	WebinarPrivate         *WebinarPrivate       `db:"-" json:"webinar_private,omitempty"`
}

// WebinarInvoiceMember keeps the batch, plan and transaction as they were when
// the payment settled.
type WebinarInvoiceMember struct {
	Base
	SoftDelete
	UserID       uuid.UUID       `db:"user_id" json:"user_id"`
	WebinarBatch json.RawMessage `db:"webinar_batch" json:"webinar_batch"`
	WebinarPlan  json.RawMessage `db:"webinar_plan" json:"webinar_plan"`
	Transaction  json.RawMessage `db:"transaction" json:"transaction"`
	User         *UserRef        `db:"-" json:"user,omitempty"`
}
