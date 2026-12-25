import type { PaginateDto } from '@house-of-wizard/shared/dtos/paginate'
import type { AxiosItemResponse, AxiosListResponse } from '@house-of-wizard/shared/types/api'

import type { Models } from '../models'

import { api } from '../client-fetch'

export type WebinarListParams = PaginateDto & { search?: string }

export const webinarServices = {
  list: (params: WebinarListParams): Promise<AxiosListResponse<Models.Webinar>> =>
    api.get('/v1/webinars', { params }),
  slug: (slug: string): Promise<AxiosItemResponse<Models.Webinar>> =>
    api.get(`/v1/webinars/me/${encodeURIComponent(slug)}`),
  myAttendances: (params: PaginateDto): Promise<AxiosListResponse<Models.WebinarAttendanceLog>> =>
    api.get('/v1/webinars-attendances-logs/me', { params }),
  activeBatch: (): Promise<AxiosItemResponse<Models.WebinarBatch | null>> =>
    api.get('/v1/webinars-privates-batches/active'),
  activePlans: (): Promise<AxiosListResponse<Models.WebinarPlan>> =>
    api.get('/v1/webinars-privates-plans/active'),
}
