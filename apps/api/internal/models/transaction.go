package models

import (
	"time"

	"github.com/google/uuid"
)

// Transaction amounts are whole rupiah. The raw Midtrans notification
// (payment_callback) stays in the database: no client needs it.
type Transaction struct {
	Base
	SoftDelete
	UserID         uuid.UUID           `db:"user_id" json:"user_id"`
	Provider       string              `db:"provider" json:"provider"`
	VoucherCode    *string             `db:"voucher_code" json:"voucher_code"`
	VoucherNominal int64               `db:"voucher_nominal" json:"voucher_nominal"`
	UniqCode       int                 `db:"uniq_code" json:"uniq_code"`
	Total          int64               `db:"total" json:"total"`
	PaymentID      *string             `db:"payment_id" json:"payment_id"`
	PaymentMethod  *string             `db:"payment_method" json:"payment_method"`
	PaymentType    *string             `db:"payment_type" json:"payment_type"`
	PaymentStatus  string              `db:"payment_status" json:"payment_status"`
	PaymentDate    *time.Time          `db:"payment_date" json:"payment_date"`
	PaymentURL     *string             `db:"payment_url" json:"payment_url"`
	PaymentToken   *string             `db:"payment_token" json:"payment_token"`
	User           *UserRef            `db:"-" json:"user,omitempty"`
	Details        []TransactionDetail `db:"-" json:"details,omitempty"`
}

type TransactionDetail struct {
	Base
	SoftDelete
	TransactionID        uuid.UUID  `db:"transaction_id" json:"transaction_id"`
	WebinarPrivatePlanID *uuid.UUID `db:"webinar_private_plan_id" json:"webinar_private_plan_id"`
	WebinarPrivateID     *uuid.UUID `db:"webinar_private_id" json:"webinar_private_id"`
	// PlanTitle is what the plan is called now.
	PlanTitle *string `db:"-" json:"plan_title,omitempty"`
}
