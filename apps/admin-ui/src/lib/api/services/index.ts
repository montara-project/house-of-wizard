import { HTTP_METHOD, type Resources } from '@house-of-wizard/shared/types/api'

import type { Models } from '../models'

import { clientResource } from '../resource'
import { analyticsServices } from './analytics'
import { authServices } from './auth'

const { GET, POST, PUT, DELETE } = HTTP_METHOD

/** A resource the admin app only lists. */
const readable = <TModel>(path: string): Resources<[HTTP_METHOD.GET], TModel> =>
  clientResource(path, [GET])

/** A resource the admin app lists and removes from. */
const removable = <TModel>(
  path: string
): Resources<[HTTP_METHOD.GET, HTTP_METHOD.DELETE], TModel> => clientResource(path, [GET, DELETE])

/** A resource the admin app manages fully. */
const editable = <TModel>(
  path: string
): Resources<[HTTP_METHOD.GET, HTTP_METHOD.POST, HTTP_METHOD.PUT, HTTP_METHOD.DELETE], TModel> =>
  clientResource(path, [GET, POST, PUT, DELETE])

export const services = {
  auth: authServices,
  analytics: analyticsServices,
  users: readable<Models.User>('/v1/users'),
  roles: readable<Models.Role>('/v1/roles'),
  categories: readable<Models.Category>('/v1/categories'),
  instructors: editable<Models.Instructor>('/v1/instructors'),
  webinars: editable<Models.Webinar>('/v1/webinars'),
  webinarBatches: editable<Models.WebinarBatch>('/v1/webinars-privates-batches'),
  webinarPlans: editable<Models.WebinarPlan>('/v1/webinars-privates-plans'),
  webinarPrivates: editable<Models.WebinarPrivate>('/v1/webinars-privates'),
  webinarMembers: removable<Models.WebinarMember>('/v1/webinars-privates-members'),
  transactions: readable<Models.Transaction>('/v1/transactions'),
} as const
