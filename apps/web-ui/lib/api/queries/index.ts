import { authQueries } from './auth'
import { transactionQueries } from './transaction'
import { webinarQueries } from './webinar'

export const queries = {
  auth: authQueries,
  transactions: transactionQueries,
  webinars: webinarQueries,
} as const
