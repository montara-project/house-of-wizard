import {
  FieldDescription,
  FieldGroup,
  FieldSeparator,
} from '@house-of-wizard/shared/components/ui/field'
import { Skeleton } from '@house-of-wizard/shared/components/ui/skeleton'
import { cn } from '@house-of-wizard/shared/lib/utils'
import { IconChartArcs } from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'

import { queries } from '@/lib/api/queries'

import OidcButton from './oidc-button'
import PasswordForm from './password-form'

export default function LoginForm({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div className={cn('flex flex-col gap-6', className)} {...props}>
      <FieldGroup>
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-8 items-center justify-center rounded-md">
            <IconChartArcs className="size-6" />
          </div>
          <h1 className="text-xl font-bold">House of Wizard</h1>
          <FieldDescription>Sign in to continue</FieldDescription>
        </div>

        <SignInOptions />
      </FieldGroup>
    </div>
  )
}

/** The sign-in methods the API has enabled. */
function SignInOptions() {
  const { data: methods, isPending } = useQuery(queries.auth.methods())

  if (isPending) return <Skeleton className="h-48 w-full" />

  // Without an answer, offer the password: the API still refuses it when it is off.
  if (!methods) return <PasswordForm />

  if (!methods.password && !methods.oidc) {
    return (
      <FieldDescription role="alert" className="text-center">
        {methods.oidc_name} is not available right now. Please contact the system administrator.
      </FieldDescription>
    )
  }

  return (
    <>
      {methods.password && <PasswordForm />}
      {methods.password && methods.oidc && <FieldSeparator>Or</FieldSeparator>}
      {methods.oidc && <OidcButton providerName={methods.oidc_name} />}
    </>
  )
}
