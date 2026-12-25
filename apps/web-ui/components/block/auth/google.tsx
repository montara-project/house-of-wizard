'use client'

import { Icons } from '@house-of-wizard/shared/components/block/common/icons'
import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Field } from '@house-of-wizard/shared/components/ui/field'
import { toastAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import { useMutation } from '@tanstack/react-query'

import { queries } from '@/lib/api/queries'
import { RETURN_PARAM } from '@/lib/auth/return-path'

export default function SignInWithGoogle({ returnTo }: { returnTo: string }) {
  const googleUrl = useMutation(queries.auth.googleUrl())

  const openGoogle = () => {
    const callback = new URL('/auth/callback', window.location.origin)
    callback.searchParams.set(RETURN_PARAM, returnTo)
    googleUrl.mutate(callback.href, {
      onSuccess: (url) => window.location.assign(url),
      onError: toastAxiosError,
    })
  }

  return (
    <Field className="w-full">
      <Button
        variant="outline"
        type="button"
        className="h-10 w-full text-base"
        disabled={googleUrl.isPending}
        onClick={openGoogle}
      >
        <Icons.googleColorful className="size-6" />
        <span>Login with Google</span>
      </Button>
    </Field>
  )
}
