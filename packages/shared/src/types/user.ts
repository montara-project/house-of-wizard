import type { ISO8601DateString } from '@house-of-wizard/shared/types/time'

export interface BaseModel {
  id: string
  created_at: ISO8601DateString
  updated_at: ISO8601DateString
  deleted_at?: ISO8601DateString | null
}

export interface Role extends BaseModel {
  name: string
}

export interface User extends BaseModel {
  fullname: string
  email: string | null
  image: string | null
  phone: string | null
  address: string | null
  wallet_address: string | null
  is_active: boolean
  is_blocked: boolean
  role_id: string
  upload_id: string | null
  role?: Role
}

/** The part of a user that other records embed; the email only for admins. */
export interface UserRef {
  id: string
  fullname: string
  email?: string | null
}
