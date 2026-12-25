import type { Metadata } from 'next'

import LoginForm from '@/components/block/auth/login-form'
import { redirectIfAuthenticated } from '@/lib/auth/handler'
import { RETURN_PARAM, safeReturnPath } from '@/lib/auth/return-path'

export const metadata: Metadata = { title: 'Sign In' }

interface SignInPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const returnTo = safeReturnPath(String((await searchParams)[RETURN_PARAM] ?? ''))
  await redirectIfAuthenticated(returnTo)

  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-brand-canvas p-6 md:p-10">
      <div className="w-full max-w-sm md:max-w-4xl">
        <LoginForm returnTo={returnTo} />
      </div>
    </main>
  )
}
