import type { PaginateDto } from '@house-of-wizard/shared/dtos/paginate'

import { keepPreviousData, queryOptions } from '@tanstack/react-query'

import type { WebinarListParams } from '../services/webinar'

import { services } from '../services'

export const WEBINAR_QUERY_KEY = 'webinars'
export const ATTENDANCE_QUERY_KEY = 'attendances'
export const WEBINAR_BATCH_QUERY_KEY = 'webinar-batches'
export const WEBINAR_PLAN_QUERY_KEY = 'webinar-plans'

const list = (params: WebinarListParams) =>
  queryOptions({
    queryKey: [WEBINAR_QUERY_KEY, 'list', params],
    // Keep the cards in place while the next page or search loads.
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await services.webinars.list(params)
      return res.data
    },
  })

const slug = (value: string) =>
  queryOptions({
    queryKey: [WEBINAR_QUERY_KEY, 'slug', value],
    queryFn: async () => {
      const res = await services.webinars.slug(value)
      return res.data
    },
  })

/** The signed-in user's attendance history. */
const myAttendances = (params: PaginateDto) =>
  queryOptions({
    queryKey: [ATTENDANCE_QUERY_KEY, params],
    queryFn: async () => {
      const res = await services.webinars.myAttendances(params)
      return res.data
    },
  })

/** The private cohort open for enrollment, or null. */
const activeBatch = () =>
  queryOptions({
    queryKey: [WEBINAR_BATCH_QUERY_KEY, 'active'],
    queryFn: async () => {
      const res = await services.webinars.activeBatch()
      return res.data
    },
  })

const activePlans = () =>
  queryOptions({
    queryKey: [WEBINAR_PLAN_QUERY_KEY, 'active'],
    queryFn: async () => {
      const res = await services.webinars.activePlans()
      return res.data
    },
  })

export const webinarQueries = {
  list,
  slug,
  myAttendances,
  activeBatch,
  activePlans,
} as const
