import { AUTH_STORAGE_KEYS } from '@house-of-wizard/shared/constants/auth'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { signInPath } from './return-path'

/**
 * Server-side session check for layouts and pages.
 *
 * Tokens live in cookies (see the shared `token-storage`). A refresh token
 * alone is still a session: the API client trades it on the first 401, and
 * reloads the page signed out when that fails too. This only decides what to
 * render; the API checks the tokens themselves.
 */
export async function hasSession() {
  const store = await cookies()
  return store.has(AUTH_STORAGE_KEYS.ACCESS_TOKEN) || store.has(AUTH_STORAGE_KEYS.REFRESH_TOKEN)
}

/** Send visitors without a session to sign-in, and back to `returnTo` afterwards. */
export async function requireSession(returnTo: string) {
  if (!(await hasSession())) {
    redirect(signInPath(returnTo))
  }
}

/** Redirect to `href` if the user is already signed in. */
export async function redirectIfAuthenticated(href: string) {
  if (await hasSession()) {
    redirect(href)
  }
}
