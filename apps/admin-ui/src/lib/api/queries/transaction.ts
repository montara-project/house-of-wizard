import type { Models } from '../models'

import { listQuery } from '../query-factory'
import { services } from '../services'

export const TRANSACTION_QUERY_KEY = 'transactions'

export const transactionQueries = {
  list: listQuery<Models.Transaction>(TRANSACTION_QUERY_KEY, services.transactions),
} as const
