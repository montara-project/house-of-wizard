import type { SignInDto } from '@house-of-wizard/shared/dtos/auth'
import type { TokenPair } from '@house-of-wizard/shared/lib/token-storage'
import type { AxiosDeleteResponse, AxiosItemResponse } from '@house-of-wizard/shared/types/api'

import { AUTH_PATH } from '@house-of-wizard/shared/lib/api-client'

import type { Models } from '../models'

import { api } from '../client-fetch'

// Sign-in is served by the auth library, which answers without the `data` envelope.
export const authServices = {
  signIn: (body: SignInDto) => api.post<TokenPair>(`${AUTH_PATH}/email-password/sign-in`, body),
  signOut: (): Promise<AxiosDeleteResponse> => api.post(`${AUTH_PATH}/sign-out`),
  me: (): Promise<AxiosItemResponse<Models.User>> => api.get('/v1/users/me'),
}
