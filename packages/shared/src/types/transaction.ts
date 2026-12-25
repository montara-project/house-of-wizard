import type { PaymentStatus } from '@house-of-wizard/shared/constants/payment'
import type { ISO8601DateString } from '@house-of-wizard/shared/types/time'
import type { BaseModel, UserRef } from '@house-of-wizard/shared/types/user'

export interface TransactionDetail extends BaseModel {
  transaction_id: string
  webinar_private_plan_id: string | null
  webinar_private_id: string | null
  plan_title?: string
}

export interface Transaction extends BaseModel {
  user_id: string
  provider: string
  voucher_code: string | null
  voucher_nominal: number
  uniq_code: number
  /** Whole rupiah. */
  total: number
  payment_id: string | null
  payment_method: string | null
  payment_type: string | null
  payment_status: PaymentStatus
  payment_date: ISO8601DateString | null
  payment_url: string | null
  payment_token: string | null
  user?: UserRef
  details?: TransactionDetail[]
}
