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

// Passwords are sent as typed: a space at either end is part of the password.
export const ChangePasswordSchema = z
  .object({
    old_password: z.string().nonempty('The current password field is required.'),
    password: z
      .string()
      .min(8, 'The new password must have 8 characters at least.')
      .max(128, 'The new password may have 128 characters at most.'),
    confirm_password: z.string(),
  })
  .refine((value) => value.password === value.confirm_password, {
    path: ['confirm_password'],
    error: 'The passwords do not match.',
  })

export type ChangePasswordDto = Pick<
  z.output<typeof ChangePasswordSchema>,
  'old_password' | 'password'
>
