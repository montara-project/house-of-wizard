package models

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
)

// Webinar is a public session, called "mini course" in the admin UI.
type Webinar struct {
	Base
	SoftDelete
	Title            string    `db:"title" json:"title"`
	Slug             string    `db:"slug" json:"slug"`
	Description      *string   `db:"description" json:"description"`
	Speakers         string    `db:"speakers" json:"speakers"`
	CategoryID       uuid.UUID `db:"category_id" json:"category_id"`
	StartDate        time.Time `db:"start_date" json:"start_date"`
	EndDate          time.Time `db:"end_date" json:"end_date"`
	WebinarURL       *string   `db:"webinar_url" json:"webinar_url"`
	RecordingURL     *string   `db:"recording_url" json:"recording_url"`
	IpfsCID          *string   `db:"ipfs_cid" json:"ipfs_cid"`
	IsActive         bool      `db:"is_active" json:"is_active"`
	IsPremium        bool      `db:"is_premium" json:"is_premium"`
	ChainID          string    `db:"chain_id" json:"chain_id"`
	Category         *Category `db:"-" json:"category,omitempty"`
	TotalParticipant int64     `db:"-" json:"total_participant"`
}

type WebinarAttendance struct {
	Base
	SoftDelete
	WebinarID     uuid.UUID       `db:"webinar_id" json:"webinar_id"`
	UserID        *uuid.UUID      `db:"user_id" json:"user_id"`
	Fullname      string          `db:"fullname" json:"fullname"`
	CheckIn       time.Time       `db:"check_in" json:"check_in"`
	WalletAddress *string         `db:"wallet_address" json:"wallet_address"`
	Metadata      json.RawMessage `db:"metadata" json:"metadata"`
	Webinar       *Webinar        `db:"-" json:"webinar,omitempty"`
}

type WebinarEnroll struct {
	Base
	SoftDelete
	UserID    uuid.UUID  `db:"user_id" json:"user_id"`
	WebinarID uuid.UUID  `db:"webinar_id" json:"webinar_id"`
	ExpiredAt *time.Time `db:"expired_at" json:"expired_at"`
	User      *UserRef   `db:"-" json:"user,omitempty"`
	Webinar   *Webinar   `db:"-" json:"webinar,omitempty"`
}

// AttendedWebinar is the snapshot a log entry keeps of the attended session.
// The dates stay text: imported entries were written by another system, and one
// odd date must not make a whole list unreadable.
type AttendedWebinar struct {
	Title      string `json:"title"`
	Instructor string `json:"instructor"`
	Category   string `json:"category"`
	StartDate  string `json:"start_date"`
	EndDate    string `json:"end_date"`
}

type WebinarLogAttendance struct {
	Base
	SoftDelete
	UserID       uuid.UUID       `db:"user_id" json:"user_id"`
	AttendanceAt time.Time       `db:"attendance_at" json:"attendance_at"`
	Type         string          `db:"type" json:"type"`
	Webinar      AttendedWebinar `db:"webinar" json:"webinar"`
}
