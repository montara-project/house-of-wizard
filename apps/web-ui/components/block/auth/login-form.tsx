import { Icons } from '@house-of-wizard/shared/components/block/common/icons'
import { Card, CardContent } from '@house-of-wizard/shared/components/ui/card'
import { FieldDescription } from '@house-of-wizard/shared/components/ui/field'
import { SITE_NAME } from '@house-of-wizard/shared/constants/meta'
import Link from 'next/link'

import { ASSETS } from '@/lib/constants/assets'

import SignInWithGoogle from './google'
import ProviderButton from './provider-button'

const SOON_PROVIDERS = [
  { label: 'Login with Microsoft', icon: Icons.microsoftColorful },
  { label: 'Login with GitHub', icon: Icons.github },
  { label: 'Login with Web3 (Base)', icon: Icons.base },
]

/** Sign-in card. `returnTo` is the page to open once signed in. */
export default function LoginForm({ returnTo }: { returnTo: string }) {
  return (
    <div className="flex flex-col gap-6">
      <Card className="overflow-hidden rounded-lg p-0 shadow-none">
        <CardContent className="grid p-0 md:min-h-120 md:grid-cols-2">
          <div className="flex flex-col justify-center gap-8 p-6 md:p-8">
            <div className="flex flex-col items-center gap-1 text-center">
              <h1 className="font-serif text-2xl font-bold">{SITE_NAME}</h1>
              <p className="text-balance text-muted-foreground">Choose how you want to sign in</p>
            </div>

            <div className="flex flex-col gap-3">
              <SignInWithGoogle returnTo={returnTo} />
              {SOON_PROVIDERS.map((provider) => (
                <ProviderButton key={provider.label} {...provider} soon />
              ))}
            </div>

            <FieldDescription className="text-center">
              New here? Continue with Google to create your account.
            </FieldDescription>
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
