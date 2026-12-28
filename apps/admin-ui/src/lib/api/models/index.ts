export namespace Models {
  export type AnalyticsOverview = import('./analytics').AnalyticsOverview
  export type Category = import('@house-of-wizard/shared/types/webinar').Category
  export type Instructor = import('./instructor').Instructor
  export type Role = import('@house-of-wizard/shared/types/user').Role
  export type SignInMethods = import('./auth').SignInMethods
  export type Transaction = import('@house-of-wizard/shared/types/transaction').Transaction
  export type User = import('@house-of-wizard/shared/types/user').User
  export type Webinar = import('@house-of-wizard/shared/types/webinar').Webinar
  export type WebinarBatch = import('@house-of-wizard/shared/types/webinar-private').WebinarBatch
  export type WebinarMember = import('@house-of-wizard/shared/types/webinar-private').WebinarMember
  export type WebinarPlan = import('@house-of-wizard/shared/types/webinar-private').WebinarPlan
  export type WebinarPrivate =
    import('@house-of-wizard/shared/types/webinar-private').WebinarPrivate
}
