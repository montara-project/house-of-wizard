package models

import "github.com/google/uuid"

// Instructor amounts are whole rupiah.
type Instructor struct {
	Base
	SoftDelete
	UserID           uuid.UUID `db:"user_id" json:"user_id"`
	Status           string    `db:"status" json:"status"`
	Bio              string    `db:"bio" json:"bio"`
	Image            *string   `db:"image" json:"image"`
	IsActive         bool      `db:"is_active" json:"is_active"`
	IsVerified       bool      `db:"is_verified" json:"is_verified"`
	Balance          int64     `db:"balance" json:"balance"`
	TotalWithdraw    int64     `db:"total_withdraw" json:"total_withdraw"`
	TotalWithdrawFee int64     `db:"total_withdraw_fee" json:"total_withdraw_fee"`
	User             *UserRef  `db:"-" json:"user,omitempty"`
}

// InstructorRef is the part of an instructor that other resources embed.
type InstructorRef struct {
	Base
	UserID     uuid.UUID `json:"user_id"`
	Status     string    `json:"status"`
	Bio        string    `json:"bio"`
	Image      *string   `json:"image"`
	IsActive   bool      `json:"is_active"`
	IsVerified bool      `json:"is_verified"`
	User       *UserRef  `json:"user,omitempty"`
}
