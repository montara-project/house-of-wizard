import { nullableText, requiredString } from '@house-of-wizard/shared/lib/validation'
import z from 'zod'

export const ProfileSchema = z.object({
  fullname: requiredString('full name').max(150, 'The full name may have 150 characters at most.'),
  phone: nullableText().refine((value) => value === null || /^\+?[0-9 ()-]{6,20}$/.test(value), {
    error: 'The phone must be a valid phone number.',
  }),
  address: nullableText().refine((value) => value === null || value.length <= 500, {
    error: 'The address may have 500 characters at most.',
  }),
})

export type ProfileDto = z.output<typeof ProfileSchema>
