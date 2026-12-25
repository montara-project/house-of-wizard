import type { Metadata } from 'next'

import GoogleCallback from '@/components/block/auth/google-callback'
import { RETURN_PARAM, safeReturnPath } from '@/lib/auth/return-path'

export const metadata: Metadata = { title: 'Signing In', robots: { index: false } }

interface AuthCallbackPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function AuthCallbackPage({ searchParams }: AuthCallbackPageProps) {
  const returnTo = safeReturnPath(String((await searchParams)[RETURN_PARAM] ?? ''))

  return (
    <main className="flex min-h-svh items-center justify-center bg-brand-canvas p-6">
      <GoogleCallback returnTo={returnTo} />
    </main>
  )
}
