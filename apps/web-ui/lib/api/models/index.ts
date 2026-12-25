export namespace Models {
  export type CheckoutSession = import('./checkout').CheckoutSession
  export type Transaction = import('@house-of-wizard/shared/types/transaction').Transaction
  export type User = import('@house-of-wizard/shared/types/user').User
  export type Webinar = import('@house-of-wizard/shared/types/webinar').Webinar
  export type WebinarAttendanceLog =
    import('@house-of-wizard/shared/types/webinar').WebinarAttendanceLog
  export type WebinarBatch = import('@house-of-wizard/shared/types/webinar-private').WebinarBatch
  export type WebinarPlan = import('@house-of-wizard/shared/types/webinar-private').WebinarPlan
}
