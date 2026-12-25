import { PAYMENT_STATUS } from '@house-of-wizard/shared/constants/payment'
import { mutationOptions, queryOptions } from '@tanstack/react-query'

import { services } from '../services'

export const TRANSACTION_QUERY_KEY = 'transactions'

const POLL_INTERVAL = 4000

/** One transaction, asked again until the payment provider has settled it. */
const payment = (id: string) =>
  queryOptions({
    queryKey: [TRANSACTION_QUERY_KEY, id],
    staleTime: 0,
    queryFn: async () => {
      const res = await services.transactions.get(id)
      return res.data
    },
    refetchInterval: (query) => {
      const status = query.state.data?.data.payment_status
      return status === PAYMENT_STATUS.PENDING && POLL_INTERVAL
    },
  })

/** Open a transaction for a plan. */
const checkout = () =>
  mutationOptions({
    mutationFn: async (planId: string) => {
      const res = await services.transactions.checkout([planId])
      return res.data.data
    },
  })

export const transactionQueries = {
  payment,
  checkout,
} as const
