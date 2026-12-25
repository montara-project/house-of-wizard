import type { SignInDto } from '@house-of-wizard/shared/dtos/auth'

import { throwAxiosError } from '@house-of-wizard/shared/lib/axios-error'
import {
  clearAuthTokens,
  setAuthTokens,
  type TokenPair,
} from '@house-of-wizard/shared/lib/token-storage'

import { services } from '../api/services'

/** Store the tokens, and drop them again when the API refuses the account. */
async function startSession(requestTokens: () => Promise<{ data: TokenPair }>) {
  try {
    const tokens = await requestTokens()
    setAuthTokens(tokens.data)
    // Blocked and inactive accounts get tokens but no access.
    await services.auth.me()
  } catch (error) {
    clearAuthTokens()
    throwAxiosError(error)
  }
}

export function signInWithEmail(credentials: SignInDto) {
  return startSession(() => services.auth.signIn(credentials))
}

/** Finish a Google sign-in, which left the browser with the API's session cookie. */
export function finishGoogleSignIn() {
  return startSession(() => services.auth.tokens())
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
