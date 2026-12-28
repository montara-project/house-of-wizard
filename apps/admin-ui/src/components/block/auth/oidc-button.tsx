import { Button } from '@house-of-wizard/shared/components/ui/button'
import { Field } from '@house-of-wizard/shared/components/ui/field'
import { toastAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import { IconKey } from '@tabler/icons-react'
import { useMutation } from '@tanstack/react-query'

import { queries } from '@/lib/api/queries'

export default function OidcButton({ providerName }: { providerName: string }) {
  const oidcUrl = useMutation(queries.auth.oidcUrl())

  const openProvider = () => {
    oidcUrl.mutate(`${window.location.origin}/auth/callback`, {
      onSuccess: (url) => window.location.assign(url),
      onError: toastAxiosError,
    })
  }

  return (
    <Field>
      <Button variant="outline" type="button" disabled={oidcUrl.isPending} onClick={openProvider}>
        <IconKey />
        Continue with {providerName}
      </Button>
    </Field>
  )
}
