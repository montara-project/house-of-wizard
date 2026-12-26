import type { SignInDto } from '@house-of-wizard/shared/dtos/auth'
import type { TokenPair } from '@house-of-wizard/shared/lib/token-storage'
import type { AxiosDeleteResponse, AxiosItemResponse } from '@house-of-wizard/shared/types/api'

import { AUTH_PATH } from '@house-of-wizard/shared/lib/api-client'

import type { Models } from '../models'

import { api } from '../client-fetch'

// Endpoints under AUTH_PATH come from the auth library, which answers without
// the `data` envelope.
export const authServices = {
  signIn: (body: SignInDto) => api.post<TokenPair>(`${AUTH_PATH}/email-password/sign-in`, body),
  signOut: (): Promise<AxiosDeleteResponse> => api.post(`${AUTH_PATH}/sign-out`),
  methods: () => api.get<Models.SignInMethods>(`${AUTH_PATH}/methods`),
  /** The OIDC provider's page; it returns the browser to `redirectTo` with a session cookie. */
  oidcUrl: (redirectTo: string) =>
    api.get<{ auth_url: string }>(`${AUTH_PATH}/oauth2/authorize/oidc`, {
      params: { redirect_to: redirectTo },
    }),
  /** Trade the API's session cookie for tokens. */
  tokens: () => api.post<TokenPair>(`${AUTH_PATH}/token`),
  me: (): Promise<AxiosItemResponse<Models.User>> => api.get('/v1/users/me'),
}
