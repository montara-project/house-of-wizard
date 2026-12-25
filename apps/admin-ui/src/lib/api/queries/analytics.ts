import { queryOptions } from '@tanstack/react-query'

import { services } from '../services'

export const ANALYTICS_QUERY_KEY = 'analytics'

const overview = () =>
  queryOptions({
    queryKey: [ANALYTICS_QUERY_KEY, 'overview'],
    queryFn: async () => {
      const res = await services.analytics.overview()
      return res.data.data
    },
  })

export const analyticsQueries = { overview } as const
