import { mutationOptions, queryOptions } from '@tanstack/react-query'

import { getQueryClient } from '@/lib/providers/react-query'

import type { ChangePasswordDto, ProfileDto } from '../dtos/profile'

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

const updateProfile = () =>
  mutationOptions({
    mutationFn: async (body: ProfileDto) => {
      const res = await services.auth.updateProfile(body)
      return res.data
    },
    onSuccess: () => getQueryClient().invalidateQueries({ queryKey: [PROFILE_QUERY_KEY] }),
  })

/** Changes the password. The API then ends every session, this one included. */
const changePassword = () =>
  mutationOptions({
    mutationFn: async ({ old_password, password }: ChangePasswordDto) => {
      const res = await services.auth.changePassword({ old_password, password })
      return res.data
    },
  })

/** Ask for Google's consent page, which returns the browser to the given URL. */
const googleUrl = () =>
  mutationOptions({
    mutationFn: async (redirectTo: string) => {
      const res = await services.auth.googleUrl(redirectTo)
      return res.data.auth_url
    },
  })

export const authQueries = {
  profile,
  googleUrl,
  updateProfile,
  changePassword,
} as const
