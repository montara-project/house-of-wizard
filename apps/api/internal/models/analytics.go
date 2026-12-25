package models

import "github.com/google/uuid"

type StatusCount struct {
	Status string `json:"status"`
	Count  int64  `json:"count"`
}

type WebinarAttendanceCount struct {
	ID              uuid.UUID `json:"id"`
	Title           string    `json:"title"`
	AttendanceCount int64     `json:"attendance_count"`
}

// AnalyticsOverview is the data of the admin analytics page.
type AnalyticsOverview struct {
	TransactionTotal    int64                    `json:"transaction_total"`
	TransactionStatuses []StatusCount            `json:"transaction_statuses"`
	ActiveUserTotal     int64                    `json:"active_user_total"`
	MiniCourseTotal     int64                    `json:"mini_course_total"`
	MiniCourses         []WebinarAttendanceCount `json:"mini_courses"`
}
