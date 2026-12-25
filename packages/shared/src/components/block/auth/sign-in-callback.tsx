'use client'

import EmptyState from '@house-of-wizard/shared/components/block/common/empty-state'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { IconAlertTriangle } from '@tabler/icons-react'
import { useEffect, useState } from 'react'

interface SignInCallbackProps {
  /** Turns the session the provider's sign-in left into tokens. Keep it stable between renders. */
  finish: () => Promise<void>
  /** Page to open once signed in. */
  continueTo: string
  signInHref: string
  errorTitle: string
  /** Why the API refused the sign-in; nothing is left to finish then. */
  refusal?: string
}

/** Landing page of a sign-in at another site, such as Google: finishes it, then moves on. */
export default function SignInCallback({
  finish,
  continueTo,
  signInHref,
  errorTitle,
  refusal,
}: SignInCallbackProps) {
  const [failure, setFailure] = useState<string | null>(null)
  const errorMessage = refusal ?? failure

  useEffect(() => {
    if (refusal) return

    finish()
      .then(() => window.location.replace(continueTo))
      .catch((error: Error) => setFailure(error.message))
  }, [finish, continueTo, refusal])

  if (errorMessage === null) {
    return (
      <p role="status" className="text-muted-foreground">
        Signing you in...
      </p>
    )
  }

  return (
    <EmptyState
      icon={IconAlertTriangle}
      title={errorTitle}
      description={errorMessage}
      action={
        <Button asChild>
          <a href={signInHref}>Back to sign in</a>
        </Button>
      }
    />
  )
}
