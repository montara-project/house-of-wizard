package dtos

import (
	"github.com/google/uuid"

	"house-of-wizard/api/internal/lib/validator"
)

// CheckoutBody lists the plans to buy. The buyer comes from the session and
// the price from the database.
type CheckoutBody struct {
	PlanIDs []uuid.UUID `json:"plan_ids"`
}

func (dto CheckoutBody) Validate(v *validator.MapValidator) {
	v.Field("plan_ids").Required().Each("must list at least one plan id", func(item any) bool {
		id, ok := item.(string)
		return ok && uuid.Validate(id) == nil
	})
}

// CheckoutResult tells the web app where to send the buyer.
type CheckoutResult struct {
	TransactionID uuid.UUID `json:"transaction_id"`
	PaymentURL    string    `json:"payment_url"`
}
