'use client'

import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@house-of-wizard/shared/components/ui/field'
import { Input } from '@house-of-wizard/shared/components/ui/input'
import { Skeleton } from '@house-of-wizard/shared/components/ui/skeleton'
import { parseDto } from '@house-of-wizard/shared/dtos/parse'
import { useAppForm } from '@house-of-wizard/shared/hooks/form'
import { toastAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import { useMutation, useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'

import type { Models } from '@/lib/api/models'

import { ProfileSchema } from '@/lib/api/dtos/profile'
import { queries } from '@/lib/api/queries'

import ProfileCard from './profile-card'

export default function GeneralContent() {
  const { data, isLoading } = useQuery(queries.auth.profile())

  return (
    <ProfileCard title="General Information">
      {isLoading && <GeneralSkeleton />}
      {data && <GeneralForm user={data.data} />}
      {!isLoading && !data && (
        <p className="py-12 text-center text-muted-foreground">Unable to load profile data.</p>
      )}
    </ProfileCard>
  )
}

function GeneralForm({ user }: { user: Models.User }) {
  const update = useMutation(queries.auth.updateProfile())

  const form = useAppForm({
    defaultValues: {
      fullname: user.fullname,
      phone: user.phone ?? '',
      address: user.address ?? '',
    },
    validators: { onSubmit: ProfileSchema },
    onSubmit: async ({ value }) => {
      try {
        await update.mutateAsync(parseDto(ProfileSchema, value))
        toast.success('Profile updated')
      } catch (error) {
        toastAxiosError(error)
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
        <form.AppField
          name="fullname"
          children={(field) => (
            <field.TextField label="Full Name" placeholder="Your full name" autoComplete="name" />
          )}
        />
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input id="email" variant="lg" value={user.email ?? ''} disabled readOnly />
        </Field>
        <form.AppField
          name="phone"
          children={(field) => (
            <field.TextField
              label="Phone"
              type="tel"
              placeholder="Your phone number"
              autoComplete="tel"
            />
          )}
        />
        <form.AppField
          name="address"
          children={(field) => (
            <field.TextField
              label="Address"
              placeholder="Your address"
              autoComplete="street-address"
            />
          )}
        />
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={update.isPending}
            className="font-serif font-semibold tracking-wide"
          >
            {update.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </FieldGroup>
    </form>
  )
}

function GeneralSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-10 w-full" />
        </div>
      ))}
    </div>
  )
}
