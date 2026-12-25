'use client'

import EmptyState from '@house-of-wizard/shared/components/block/common/empty-state'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { IconAlertTriangle } from '@tabler/icons-react'
import { useEffect, useState } from 'react'

import { signInPath } from '@/lib/auth/return-path'
import { finishGoogleSignIn } from '@/lib/auth/session'

/** Landing page of a Google sign-in: stores the tokens, then moves on. */
export default function GoogleCallback({ returnTo }: { returnTo: string }) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    finishGoogleSignIn()
      .then(() => window.location.replace(returnTo))
      .catch((error: Error) => setErrorMessage(error.message))
  }, [returnTo])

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
      title="Google sign-in failed"
      description={errorMessage}
      action={
        <Button asChild>
          <a href={signInPath(returnTo)}>Back to sign in</a>
        </Button>
      }
    />
  )
}
