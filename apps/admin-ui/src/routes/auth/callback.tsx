import SignInCallback from '@house-of-wizard/shared/components/block/auth/sign-in-callback'
import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { finishOidcSignIn, NO_ACCESS_MESSAGE } from '@/lib/auth/session'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/auth/callback')({
  // The API adds `error` when it refuses the account.
  validateSearch: z.object({ error: z.string().optional().catch(undefined) }),
  head: () => pageHead('Signing In'),
  component: RouteComponent,
})

function RouteComponent() {
  const { error } = Route.useSearch()

  return (
    <main className="bg-background flex min-h-svh items-center justify-center p-6">
      <SignInCallback
        finish={finishOidcSignIn}
        continueTo="/dashboard"
        signInHref="/sign-in"
        errorTitle="Sign-in failed"
        refusal={error ? NO_ACCESS_MESSAGE : undefined}
      />
    </main>
  )
}
