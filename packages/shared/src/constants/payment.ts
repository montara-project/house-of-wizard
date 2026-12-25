export const PAYMENT_STATUS = {
  PENDING: 'pending',
  SUCCESS: 'success',
  SETTLEMENT: 'settlement',
  PAID: 'paid',
  FAILED: 'failed',
  CANCELED: 'canceled',
} as const

export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS]

const PAID_STATUSES: PaymentStatus[] = [
  PAYMENT_STATUS.SUCCESS,
  PAYMENT_STATUS.SETTLEMENT,
  PAYMENT_STATUS.PAID,
]

export function isPaidStatus(status: PaymentStatus): boolean {
  return PAID_STATUSES.includes(status)
}
