import type { InstructorStatus } from '@house-of-wizard/shared/constants/instructor'
import type { BaseModel, UserRef } from '@house-of-wizard/shared/types/user'

export interface Instructor extends BaseModel {
  user_id: string
  status: InstructorStatus
  bio: string
  image: string | null
  is_active: boolean
  is_verified: boolean
  balance: number
  total_withdraw: number
  total_withdraw_fee: number
  user?: UserRef
}
