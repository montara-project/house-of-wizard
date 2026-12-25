import { analyticsQueries } from './analytics'
import { authQueries } from './auth'
import { transactionQueries } from './transaction'
import { roleQueries, userQueries } from './user'
import {
  categoryQueries,
  instructorQueries,
  webinarBatchQueries,
  webinarMemberQueries,
  webinarPlanQueries,
  webinarPrivateQueries,
  webinarQueries,
} from './webinar'

export const queries = {
  auth: authQueries,
  analytics: analyticsQueries,
  users: userQueries,
  roles: roleQueries,
  categories: categoryQueries,
  instructors: instructorQueries,
  webinars: webinarQueries,
  webinarBatches: webinarBatchQueries,
  webinarPlans: webinarPlanQueries,
  webinarPrivates: webinarPrivateQueries,
  webinarMembers: webinarMemberQueries,
  transactions: transactionQueries,
} as const
