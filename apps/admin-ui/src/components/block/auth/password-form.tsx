import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Field } from '@house-of-wizard/shared/components/ui/field'
import { SignInSchema } from '@house-of-wizard/shared/dtos/auth'
import { parseDto } from '@house-of-wizard/shared/dtos/parse'
import { useAppForm } from '@house-of-wizard/shared/hooks/form'
import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'

import { signInWithEmail } from '@/lib/auth/session'

export default function PasswordForm() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const form = useAppForm({
    defaultValues: {
      email: '',
      password: '',
    },
    validators: {
      onSubmit: SignInSchema,
      onChange: SignInSchema,
    },
    onSubmit: async ({ value }) => {
      setIsLoading(true)

      try {
        await signInWithEmail(parseDto(SignInSchema, value))
        await router.invalidate()
        await router.navigate({ to: '/dashboard' })
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'An error occurred')
      } finally {
        setIsLoading(false)
      }
    },
  })

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
    >
      <form.AppField
        name="email"
        children={(field) => (
          <field.TextField label="Email" placeholder="type your email" asterisk />
        )}
      />

      <form.AppField
        name="password"
        children={(field) => (
          <field.PasswordField label="Password" placeholder="type your password" asterisk />
        )}
      />

      <Field>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Signing in...' : 'Login'}
        </Button>
      </Field>
    </form>
  )
}
