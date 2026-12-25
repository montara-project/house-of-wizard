import type { ISO8601DateString } from '@house-of-wizard/shared/types/time'
import type { BaseModel, UserRef } from '@house-of-wizard/shared/types/user'

export interface Category extends BaseModel {
  name: string
}

export interface InstructorRef {
  id: string
  user?: UserRef
}

/** A free or premium mini course. */
export interface Webinar extends BaseModel {
  title: string
  slug: string
  description: string | null
  speakers: string
  category_id: string
  start_date: ISO8601DateString
  end_date: ISO8601DateString
  webinar_url: string | null
  recording_url: string | null
  ipfs_cid: string | null
  is_active: boolean
  is_premium: boolean
  chain_id: string
  total_participant?: number
  category?: Category
}

export interface WebinarAttendance extends BaseModel {
  webinar_id: string
  user_id: string | null
  fullname: string
  check_in: ISO8601DateString
  wallet_address: string | null
  webinar?: Webinar
}

export type AttendanceType = 'MINI_COURSE' | 'PRIVATE'

/** One line of a user's attendance history, with the webinar as it was then. */
export interface WebinarAttendanceLog extends BaseModel {
  user_id: string
  attendance_at: ISO8601DateString
  type: AttendanceType
  webinar: {
    title: string
    instructor: string
    category: string
    start_date: ISO8601DateString
    end_date: ISO8601DateString
  }
}
