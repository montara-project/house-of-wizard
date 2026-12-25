/** A transaction waiting to be paid on the Midtrans page behind `payment_url`. */
export interface CheckoutSession {
  transaction_id: string
  payment_url: string
}
