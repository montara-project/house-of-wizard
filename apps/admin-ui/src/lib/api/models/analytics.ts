export interface AnalyticsOverview {
  transaction_total: number
  transaction_statuses: { status: string; count: number }[]
  active_user_total: number
  mini_course_total: number
  mini_courses: { id: string; title: string; attendance_count: number }[]
}
