import type { AxiosItemResponse } from '@house-of-wizard/shared/types/api'

import type { Models } from '../models'

import { api } from '../client-fetch'

export const analyticsServices = {
  overview: (): Promise<AxiosItemResponse<Models.AnalyticsOverview>> =>
    api.get('/v1/analytics/overview'),
}
