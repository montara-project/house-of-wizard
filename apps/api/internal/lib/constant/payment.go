package constant

// Values of transactions.payment_status. Settlement is what Midtrans calls a
// captured payment; success and paid come from imported records.
const (
	PaymentPending    = "pending"
	PaymentSuccess    = "success"
	PaymentSettlement = "settlement"
	PaymentPaid       = "paid"
	PaymentFailed     = "failed"
	PaymentCanceled   = "canceled"
)

// IsPaid reports whether a status means the money arrived.
func IsPaid(status string) bool {
	return status == PaymentSuccess || status == PaymentSettlement || status == PaymentPaid
}
