import type { SignInDto } from '@house-of-wizard/shared/dtos/auth'

import { isAdminRole } from '@house-of-wizard/shared/constants/role'
import { throwAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import {
  clearAuthTokens,
  setAuthTokens,
  type TokenPair,
} from '@house-of-wizard/shared/lib/token-storage'

import { services } from '../api/services'

export const NO_ACCESS_MESSAGE = 'This account does not have access to the admin area.'

/** Store the tokens, and end the session again unless it is an admin's. */
async function startAdminSession(requestTokens: () => Promise<{ data: TokenPair }>) {
  try {
    const tokens = await requestTokens()
    setAuthTokens(tokens.data)

    const profile = await services.auth.me()
    if (isAdminRole(profile.data.data.role_id)) return
  } catch (error) {
    clearAuthTokens()
    throwAxiosError(error)
  }

  await signOut()
  throw new Error(NO_ACCESS_MESSAGE)
}

export function signInWithEmail(credentials: SignInDto) {
  return startAdminSession(() => services.auth.signIn(credentials))
}

/** Finish an OIDC sign-in, which left the browser with the API's session cookie. */
export function finishOidcSignIn() {
  return startAdminSession(() => services.auth.tokens())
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
