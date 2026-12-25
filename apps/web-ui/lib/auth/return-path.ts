/** Where a sign-in ends when the visitor did not come from a protected page. */
export const DEFAULT_RETURN_PATH = '/webinar'

/** Query parameter that carries the page to return to. */
export const RETURN_PARAM = 'next'

export function signInPath(returnTo: string): string {
  return `/sign-in?${new URLSearchParams({ [RETURN_PARAM]: returnTo })}`
}

/**
 * The page to open after sign-in. The value comes from the URL, so anything
 * that would leave this site falls back to the default.
 */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value) return DEFAULT_RETURN_PATH

  // Browsers drop control characters and read a backslash as a slash, so let
  // the URL parser decide which host the value really points to.
  const base = 'http://site.invalid'
  const url = URL.canParse(value, base) ? new URL(value, base) : null
  if (url?.origin !== base || !value.startsWith('/')) return DEFAULT_RETURN_PATH

  const path = url.pathname + url.search + url.hash
  return path.startsWith('//') ? DEFAULT_RETURN_PATH : path
}
