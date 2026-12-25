import { requiredString } from '@house-of-wizard/shared/lib/validation'
import z from 'zod'

export const ContactSchema = z.object({
  name: requiredString('full name'),
  email: requiredString('email').email('email must be a valid email address'),
  role: z.string().trim(),
  message: requiredString('message'),
})

export type ContactDto = z.output<typeof ContactSchema>
