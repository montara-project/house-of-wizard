import type { SignInDto } from '@house-of-wizard/shared/dtos/auth'

import { isAdminRole } from '@house-of-wizard/shared/constants/role'
import { throwAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import { clearAuthTokens, setAuthTokens } from '@house-of-wizard/shared/lib/token-storage'

import { services } from '../api/services'

/** Sign in with email and password. Only admins are let in. */
export async function signInWithEmail(credentials: SignInDto) {
  try {
    const tokens = await services.auth.signIn(credentials)
    setAuthTokens(tokens.data)

    const profile = await services.auth.me()
    if (isAdminRole(profile.data.data.role_id)) return
  } catch (error) {
    clearAuthTokens()
    throwAxiosError(error)
  }

  await signOut()
  throw new Error('This account does not have access to the admin area.')
}

/**
 * Sign out: the API ends the session, then the stored tokens are dropped.
 * Best effort: a session that is already gone still leaves the client signed out.
 */
export async function signOut() {
  try {
    await services.auth.signOut()
  } catch {
    // There is no session left to end.
  } finally {
    clearAuthTokens()
  }
}
