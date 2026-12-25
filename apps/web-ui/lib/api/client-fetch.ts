import { createApiClient } from '@house-of-wizard/shared/lib/api-client'

import { env } from '@/config/env'

/** The one axios instance every service uses. */
export const api = createApiClient({
  baseURL: env.NEXT_PUBLIC_API_URL,
  // The server decides what a visitor without a session may see: protected
  // pages redirect to sign-in, public ones render signed out.
  onSessionLost: () => window.location.reload(),
})
