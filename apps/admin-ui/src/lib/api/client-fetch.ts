import { createApiClient } from '@house-of-wizard/shared/lib/api-client'

import { env } from '@/config/env'

/** Path the browser is sent to when the session cannot be recovered. */
export const SIGN_IN_PATH = '/sign-in'

/** The one axios instance every service uses. */
export const api = createApiClient({
  baseURL: env.VITE_API_URL,
  onSessionLost: () => {
    if (window.location.pathname !== SIGN_IN_PATH) {
      window.location.assign(SIGN_IN_PATH)
    }
  },
})
