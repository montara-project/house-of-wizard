import type { Models } from '../models'

import { listQuery, optionsQuery } from '../query-factory'
import { services } from '../services'

export const USER_QUERY_KEY = 'users'
export const ROLE_QUERY_KEY = 'roles'

export const userQueries = {
  list: listQuery<Models.User>(USER_QUERY_KEY, services.users),
  options: optionsQuery<Models.User, { role_id?: string }>(USER_QUERY_KEY, services.users),
} as const

export const roleQueries = {
  list: listQuery<Models.Role>(ROLE_QUERY_KEY, services.roles),
} as const
