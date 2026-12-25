import { mutationOptions, queryOptions } from '@tanstack/react-query'

import { services } from '../services'

export const PROFILE_QUERY_KEY = 'profile'

/** The signed-in user's profile, with its role. */
const profile = () =>
  queryOptions({
    queryKey: [PROFILE_QUERY_KEY],
    // A 401 means "not signed in"; retrying only delays the redirect.
    retry: false,
    queryFn: async () => {
      const res = await services.auth.me()
      return res.data
    },
  })

/** How an admin may sign in. */
const methods = () =>
  queryOptions({
    queryKey: ['sign-in-methods'],
    // The sign-in page falls back to the password form.
    retry: false,
    queryFn: async () => {
      const res = await services.auth.methods()
      return res.data
    },
  })

/** Ask for the OIDC provider's page, which returns the browser to the given URL. */
const oidcUrl = () =>
  mutationOptions({
    mutationFn: async (redirectTo: string) => {
      const res = await services.auth.oidcUrl(redirectTo)
      return res.data.auth_url
    },
  })

export const authQueries = {
  profile,
  methods,
  oidcUrl,
} as const
