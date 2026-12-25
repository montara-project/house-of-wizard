import { Card, CardContent } from '@house-of-wizard/shared/components/ui/card'
import {
  FieldDescription,
  FieldGroup,
  FieldSeparator,
} from '@house-of-wizard/shared/components/ui/field'
import { SITE_NAME } from '@house-of-wizard/shared/constants/meta'
import Link from 'next/link'

import { ASSETS } from '@/lib/constants/assets'

import SignInEmailForm from './email-form'
import SignInWithGoogle from './google'

/** Sign-in card. `returnTo` is the page to open once signed in. */
export default function LoginForm({ returnTo }: { returnTo: string }) {
  return (
    <div className="flex flex-col gap-6">
      <Card className="overflow-hidden rounded-lg p-0 shadow-none">
        <CardContent className="grid p-0 md:grid-cols-2">
          <div className="flex flex-col gap-6 p-6 md:p-8">
            <SignInEmailForm title={SITE_NAME} returnTo={returnTo} />

            <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
              Or continue with
            </FieldSeparator>

            <FieldGroup>
              <SignInWithGoogle returnTo={returnTo} />
              <FieldDescription className="text-center">
                New here? Continue with Google to create your account.
              </FieldDescription>
            </FieldGroup>
          </div>

          <div className="relative hidden bg-muted md:block">
            <img
              src={ASSETS.LOGIN_IMAGE}
              alt=""
              className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
            />
          </div>
        </CardContent>
      </Card>

      <FieldDescription className="px-6 text-center">
        By clicking continue, you agree to our <Link href="/terms">Terms of Service</Link> and{' '}
        <Link href="/privacy">Privacy Policy</Link>.
      </FieldDescription>
    </div>
  )
}
