import { INSTRUCTOR_STATUSES } from '@house-of-wizard/shared/constants/instructor'
import { requiredEnum, requiredString } from '@house-of-wizard/shared/lib/validation'
import z from 'zod'

export const InstructorFormSchema = z.object({
  user_id: requiredString('user'),
  status: requiredEnum(INSTRUCTOR_STATUSES, 'status'),
  bio: requiredString('bio'),
  image: z.string().nullable(),
  is_active: z.boolean(),
  is_verified: z.boolean(),
  // Not editable, but an update replaces the whole record.
  balance: z.number(),
  total_withdraw: z.number(),
  total_withdraw_fee: z.number(),
})

export type InstructorFormValues = z.input<typeof InstructorFormSchema>
export type InstructorFormDto = z.output<typeof InstructorFormSchema>
