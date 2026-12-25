import type { WebinarBatchType } from '@house-of-wizard/shared/constants/webinar'
import type { ISO8601DateString } from '@house-of-wizard/shared/types/time'
import type { BaseModel, UserRef } from '@house-of-wizard/shared/types/user'
import type { Category, InstructorRef } from '@house-of-wizard/shared/types/webinar'

export interface WebinarBatch extends BaseModel {
  instructor_id: string
  assistant_id: string | null
  name: string
  batch: number
  type: WebinarBatchType
  start_date: ISO8601DateString
  end_date: ISO8601DateString
  duration: string
  is_active: boolean
  instructor?: InstructorRef
  assistant?: InstructorRef
}

/** A session of a batch, open to the members of that batch. */
export interface WebinarPrivate extends BaseModel {
  webinar_batch_id: string
  instructor_id: string
  title: string
  slug: string
  description: string | null
  category_id: string
  start_date: ISO8601DateString
  end_date: ISO8601DateString
  webinar_url: string | null
  recording_url: string | null
  recording_price: number
  recording_period: string | null
  is_active: boolean
  is_practice: boolean
  chain_id: string
  webinar_batch?: WebinarBatch
  instructor?: InstructorRef
  category?: Category
}

export interface WebinarPlan extends BaseModel {
  webinar_batch_id: string
  title: string
  description: string
  discount: number
  base_price: number
  selling_price: number
  features: { text: string }[]
  is_active: boolean
  webinar_batch?: WebinarBatch
}

export interface WebinarMember extends BaseModel {
  user_id: string
  webinar_batch_id: string
  webinar_private_id: string | null
  certificate_url: string | null
  start_date: ISO8601DateString
  end_date: ISO8601DateString | null
  is_alumni: boolean
  user?: UserRef
  webinar_batch?: WebinarBatch
  webinar_private?: WebinarPrivate
}

export interface WebinarPrivateAttendance extends BaseModel {
  webinar_private_member_id: string
  webinar_private_id: string | null
  is_attendance: boolean
  attendance_date: ISO8601DateString
  webinar_private_member?: WebinarMember
  webinar_private?: WebinarPrivate
}
