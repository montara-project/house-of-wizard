import type { AxiosItemResponse } from '@house-of-wizard/shared/types/api'

import type { Models } from '../models'

import { api } from '../client-fetch'

export const transactionServices = {
  get: (id: string): Promise<AxiosItemResponse<Models.Transaction>> =>
    api.get(`/v1/transactions/${encodeURIComponent(id)}`),
  checkout: (planIds: string[]): Promise<AxiosItemResponse<Models.CheckoutSession>> =>
    api.post('/v1/transactions', { plan_ids: planIds }),
}
