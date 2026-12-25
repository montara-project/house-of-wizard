'use client'

import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Field, FieldGroup } from '@house-of-wizard/shared/components/ui/field'
import { SignInSchema } from '@house-of-wizard/shared/dtos/auth'
import { parseDto } from '@house-of-wizard/shared/dtos/parse'
import { useAppForm } from '@house-of-wizard/shared/hooks/form'
import { toast } from 'sonner'

import { signInWithEmail } from '@/lib/auth/session'

interface SignInEmailFormProps {
  title: string
  returnTo: string
}

export default function SignInEmailForm({ title, returnTo }: SignInEmailFormProps) {
  const form = useAppForm({
    defaultValues: { email: '', password: '' },
    validators: { onSubmit: SignInSchema },
    onSubmit: async ({ value }) => {
      try {
        await signInWithEmail(parseDto(SignInSchema, value))
        // A full load, so the server renders the header signed in.
        window.location.assign(returnTo)
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'An error occurred')
      }
    },
  })

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
    >
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="font-serif text-2xl font-bold">{title}</h1>
          <p className="text-balance text-muted-foreground">Login to your account</p>
        </div>

        <form.AppField
          name="email"
          children={(field) => (
            <field.TextField
              label="Email"
              type="email"
              placeholder="type your email"
              autoComplete="email"
            />
          )}
        />

        <form.AppField
          name="password"
          children={(field) => (
            <field.PasswordField
              label="Password"
              placeholder="type your password"
              autoComplete="current-password"
            />
          )}
        />

        <Field>
          <form.Subscribe
            selector={(state) => state.isSubmitting}
            children={(isSubmitting) => (
              <Button type="submit" disabled={isSubmitting} className="h-10 w-full text-base">
                {isSubmitting ? 'Signing in...' : 'Login'}
              </Button>
            )}
          />
        </Field>
      </FieldGroup>
    </form>
  )
}
