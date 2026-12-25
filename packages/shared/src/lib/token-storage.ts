import { AUTH_STORAGE_KEYS } from '@house-of-wizard/shared/constants/auth'

const isBrowser = typeof window !== 'undefined'

// The API's access token lives 15 minutes. The refresh token cookie outlives
// the token itself (24 hours): it also marks that a session exists, which the
// API's own session cookie (7 days) can still renew.
const DEFAULT_ACCESS_TOKEN_MAX_AGE = 60 * 15
const REFRESH_TOKEN_MAX_AGE = 60 * 60 * 24 * 7

/** Token pair as the API returns it. Refreshing omits `expires_in`. */
export interface TokenPair {
  access_token: string
  refresh_token: string
  expires_in?: number
}

function writeCookie(name: string, value: string, maxAgeSeconds: number) {
  if (!isBrowser) return

  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secure}`
}

function readCookie(name: string): string | null {
  if (!isBrowser) return null

  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null
}

/**
 * Persist the tokens in cookies of the app's own origin. The API client sends
 * the access token as a Bearer header, which lets the UI talk to an API on
 * another origin.
 */
export function setAuthTokens(tokens: TokenPair) {
  writeCookie(
    AUTH_STORAGE_KEYS.ACCESS_TOKEN,
    tokens.access_token,
    tokens.expires_in ?? DEFAULT_ACCESS_TOKEN_MAX_AGE
  )
  writeCookie(AUTH_STORAGE_KEYS.REFRESH_TOKEN, tokens.refresh_token, REFRESH_TOKEN_MAX_AGE)
}

export function getStoredAccessToken(): string | null {
  return readCookie(AUTH_STORAGE_KEYS.ACCESS_TOKEN)
}

export function getStoredRefreshToken(): string | null {
  return readCookie(AUTH_STORAGE_KEYS.REFRESH_TOKEN)
}

/** Whether the browser holds a session, even one whose access token expired. */
export function hasStoredSession(): boolean {
  return Boolean(getStoredAccessToken() || getStoredRefreshToken())
}

export function clearAuthTokens() {
  writeCookie(AUTH_STORAGE_KEYS.ACCESS_TOKEN, '', 0)
  writeCookie(AUTH_STORAGE_KEYS.REFRESH_TOKEN, '', 0)
}
