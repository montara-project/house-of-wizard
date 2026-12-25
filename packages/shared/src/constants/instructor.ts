export const INSTRUCTOR_STATUSES = ['LECTURER', 'ASSISTANT'] as const

export type InstructorStatus = (typeof INSTRUCTOR_STATUSES)[number]
