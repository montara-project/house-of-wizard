import { requiredString } from '@house-of-wizard/shared/lib/validation'
import z from 'zod'

// The API stores and matches emails in lower case.
export const SignInSchema = z.object({
  email: requiredString('email').toLowerCase().email('email must be a valid email address'),
  password: requiredString('password'),
})

export type SignInDto = z.infer<typeof SignInSchema>
