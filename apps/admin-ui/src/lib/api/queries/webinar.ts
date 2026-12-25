import type { InstructorStatus } from '@house-of-wizard/shared/constants/instructor'

import type { InstructorFormDto } from '../dtos/instructor'
import type {
  WebinarBatchFormDto,
  WebinarFormDto,
  WebinarPlanFormDto,
  WebinarPrivateFormDto,
} from '../dtos/webinar'
import type { Models } from '../models'

import { deleteMutation, listQuery, optionsQuery, saveMutation } from '../query-factory'
import { services } from '../services'

export const CATEGORY_QUERY_KEY = 'categories'
export const INSTRUCTOR_QUERY_KEY = 'instructors'
export const WEBINAR_QUERY_KEY = 'webinars'
export const WEBINAR_BATCH_QUERY_KEY = 'webinar-batches'
export const WEBINAR_PLAN_QUERY_KEY = 'webinar-plans'
export const WEBINAR_PRIVATE_QUERY_KEY = 'webinar-privates'
export const WEBINAR_MEMBER_QUERY_KEY = 'webinar-members'

export const categoryQueries = {
  options: optionsQuery<Models.Category>(CATEGORY_QUERY_KEY, services.categories),
} as const

export const instructorQueries = {
  list: listQuery<Models.Instructor>(INSTRUCTOR_QUERY_KEY, services.instructors),
  options: optionsQuery<Models.Instructor, { status?: InstructorStatus }>(
    INSTRUCTOR_QUERY_KEY,
    services.instructors
  ),
  save: saveMutation<Models.Instructor, InstructorFormDto>(
    INSTRUCTOR_QUERY_KEY,
    services.instructors
  ),
  delete: deleteMutation(INSTRUCTOR_QUERY_KEY, services.instructors),
} as const

export const webinarQueries = {
  list: listQuery<Models.Webinar>(WEBINAR_QUERY_KEY, services.webinars),
  save: saveMutation<Models.Webinar, WebinarFormDto>(WEBINAR_QUERY_KEY, services.webinars),
  delete: deleteMutation(WEBINAR_QUERY_KEY, services.webinars),
} as const

export const webinarBatchQueries = {
  list: listQuery<Models.WebinarBatch>(WEBINAR_BATCH_QUERY_KEY, services.webinarBatches),
  options: optionsQuery<Models.WebinarBatch>(WEBINAR_BATCH_QUERY_KEY, services.webinarBatches),
  save: saveMutation<Models.WebinarBatch, WebinarBatchFormDto>(
    WEBINAR_BATCH_QUERY_KEY,
    services.webinarBatches
  ),
  delete: deleteMutation(WEBINAR_BATCH_QUERY_KEY, services.webinarBatches),
} as const

export const webinarPlanQueries = {
  list: listQuery<Models.WebinarPlan>(WEBINAR_PLAN_QUERY_KEY, services.webinarPlans),
  save: saveMutation<Models.WebinarPlan, WebinarPlanFormDto>(
    WEBINAR_PLAN_QUERY_KEY,
    services.webinarPlans
  ),
  delete: deleteMutation(WEBINAR_PLAN_QUERY_KEY, services.webinarPlans),
} as const

export const webinarPrivateQueries = {
  list: listQuery<Models.WebinarPrivate>(WEBINAR_PRIVATE_QUERY_KEY, services.webinarPrivates),
  save: saveMutation<Models.WebinarPrivate, WebinarPrivateFormDto>(
    WEBINAR_PRIVATE_QUERY_KEY,
    services.webinarPrivates
  ),
  delete: deleteMutation(WEBINAR_PRIVATE_QUERY_KEY, services.webinarPrivates),
} as const

export const webinarMemberQueries = {
  list: listQuery<Models.WebinarMember>(WEBINAR_MEMBER_QUERY_KEY, services.webinarMembers),
  delete: deleteMutation(WEBINAR_MEMBER_QUERY_KEY, services.webinarMembers),
} as const
