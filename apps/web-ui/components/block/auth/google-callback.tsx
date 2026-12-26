'use client'

import SignInCallback from '@house-of-wizard/shared/components/block/auth/sign-in-callback'

import { signInPath } from '@/lib/auth/return-path'
import { finishGoogleSignIn } from '@/lib/auth/session'

/** Landing page of a Google sign-in: stores the tokens, then moves on. */
export default function GoogleCallback({ returnTo }: { returnTo: string }) {
  return (
    <SignInCallback
      finish={finishGoogleSignIn}
      continueTo={returnTo}
      signInHref={signInPath(returnTo)}
      errorTitle="Google sign-in failed"
    />
  )
}
