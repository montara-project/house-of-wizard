'use client'

import { Icons } from '@house-of-wizard/shared/components/block/common/icons'
import { toastAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import { useMutation } from '@tanstack/react-query'

import { queries } from '@/lib/api/queries'
import { RETURN_PARAM } from '@/lib/auth/return-path'

import ProviderButton from './provider-button'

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
    <ProviderButton
      icon={Icons.googleColorful}
      label="Login with Google"
      disabled={googleUrl.isPending}
      onClick={openGoogle}
    />
  )
}
