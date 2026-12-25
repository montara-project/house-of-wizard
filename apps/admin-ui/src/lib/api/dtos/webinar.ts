import { WEBINAR_BATCH_TYPES } from '@house-of-wizard/shared/constants/webinar'
import {
  nullableText,
  nullableUrl,
  requiredEnum,
  requiredNonNegativeInteger,
  requiredString,
} from '@house-of-wizard/shared/lib/validation'
import z from 'zod'

const period = {
  start_date: z.date({ error: 'The start date field is required.' }),
  end_date: z.date({ error: 'The end date field is required.' }),
}

const endsAfterStart = (value: { start_date: Date; end_date: Date }) =>
  value.end_date >= value.start_date

const END_BEFORE_START = {
  path: ['end_date'],
  error: 'The end date must not be before the start date.',
}

const chainId = z.string().regex(/^\d{1,20}$/, 'The chain ID must be a number.')

/** Select value that stands for "no assistant"; a select cannot hold ''. */
export const NO_ASSISTANT = 'none'

export const WebinarFormSchema = z
  .object({
    ...period,
    title: requiredString('title'),
    description: nullableText(),
    speakers: requiredString('speakers'),
    category_id: requiredString('category'),
    webinar_url: nullableUrl('webinar URL'),
    recording_url: nullableUrl('recording URL'),
    ipfs_cid: nullableText(),
    is_active: z.boolean(),
    is_premium: z.boolean(),
    chain_id: chainId,
  })
  .refine(endsAfterStart, END_BEFORE_START)

export type WebinarFormValues = z.input<typeof WebinarFormSchema>
export type WebinarFormDto = z.output<typeof WebinarFormSchema>

export const WebinarBatchFormSchema = z
  .object({
    ...period,
    instructor_id: requiredString('instructor'),
    assistant_id: z.string().transform((value) => (value === NO_ASSISTANT ? null : value)),
    name: requiredString('name'),
    batch: requiredNonNegativeInteger('batch').min(1, 'The batch must be at least 1.'),
    type: requiredEnum(WEBINAR_BATCH_TYPES, 'type'),
    duration: requiredString('duration'),
    is_active: z.boolean(),
  })
  .refine(endsAfterStart, END_BEFORE_START)

export type WebinarBatchFormValues = z.input<typeof WebinarBatchFormSchema>
export type WebinarBatchFormDto = z.output<typeof WebinarBatchFormSchema>

export const WebinarPlanFormSchema = z.object({
  webinar_batch_id: requiredString('webinar batch'),
  title: requiredString('title'),
  description: requiredString('description'),
  discount: requiredNonNegativeInteger('discount').max(100, 'The discount must be at most 100.'),
  base_price: requiredNonNegativeInteger('base price'),
  selling_price: requiredNonNegativeInteger('selling price'),
  features: z
    .array(z.object({ text: requiredString('feature') }))
    .min(1, 'At least one feature is required.'),
  is_active: z.boolean(),
})

export type WebinarPlanFormValues = z.input<typeof WebinarPlanFormSchema>
export type WebinarPlanFormDto = z.output<typeof WebinarPlanFormSchema>

export const WebinarPrivateFormSchema = z
  .object({
    ...period,
    webinar_batch_id: requiredString('webinar batch'),
    instructor_id: requiredString('instructor'),
    category_id: requiredString('category'),
    title: requiredString('title'),
    description: nullableText(),
    webinar_url: nullableUrl('webinar URL'),
    recording_url: nullableUrl('recording URL'),
    recording_price: requiredNonNegativeInteger('recording price'),
    recording_period: nullableText(),
    is_active: z.boolean(),
    is_practice: z.boolean(),
    chain_id: chainId,
  })
  .refine(endsAfterStart, END_BEFORE_START)

export type WebinarPrivateFormValues = z.input<typeof WebinarPrivateFormSchema>
export type WebinarPrivateFormDto = z.output<typeof WebinarPrivateFormSchema>
