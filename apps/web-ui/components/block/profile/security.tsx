'use client'

import EmptyState from '@house-of-wizard/shared/components/block/common/empty-state'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { FieldGroup } from '@house-of-wizard/shared/components/ui/field'
import { parseDto } from '@house-of-wizard/shared/dtos/parse'
import { useAppForm } from '@house-of-wizard/shared/hooks/form'
import { toastAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import { clearAuthTokens } from '@house-of-wizard/shared/lib/token-storage'
import { IconCircleCheck } from '@tabler/icons-react'
import { useMutation } from '@tanstack/react-query'

import { ChangePasswordSchema } from '@/lib/api/dtos/profile'
import { queries } from '@/lib/api/queries'
import { signInPath } from '@/lib/auth/return-path'

import ProfileCard from './profile-card'

export default function SecurityContent() {
  const change = useMutation(queries.auth.changePassword())

  const form = useAppForm({
    defaultValues: { old_password: '', password: '', confirm_password: '' },
    validators: { onSubmit: ChangePasswordSchema },
    onSubmit: async ({ value }) => {
      try {
        await change.mutateAsync(parseDto(ChangePasswordSchema, value))
        // The API ended every session, so these tokens are no longer any use.
        clearAuthTokens()
      } catch (error) {
        toastAxiosError(error)
      }
    },
  })

  if (change.isSuccess) {
    return (
      <ProfileCard title="Change Password">
        <EmptyState
          icon={IconCircleCheck}
          title="Password changed"
          description="You have been signed out everywhere. Sign in again with your new password."
          action={
            <Button asChild>
              <a href={signInPath('/profile')}>Sign in</a>
            </Button>
          }
        />
      </ProfileCard>
    )
  }

  return (
    <ProfileCard title="Change Password">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          form.handleSubmit()
        }}
      >
        <FieldGroup>
          <form.AppField
            name="old_password"
            children={(field) => (
              <field.PasswordField
                label="Current Password"
                placeholder="Enter current password"
                autoComplete="current-password"
              />
            )}
          />
          <form.AppField
            name="password"
            children={(field) => (
              <field.PasswordField
                label="New Password"
                placeholder="Enter new password"
                autoComplete="new-password"
              />
            )}
          />
          <form.AppField
            name="confirm_password"
            children={(field) => (
              <field.PasswordField
                label="Confirm New Password"
                placeholder="Confirm new password"
                autoComplete="new-password"
              />
            )}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={change.isPending}
              className="font-serif font-semibold tracking-wide"
            >
              {change.isPending ? 'Updating...' : 'Update Password'}
            </Button>
          </div>
        </FieldGroup>
      </form>
    </ProfileCard>
  )
}
