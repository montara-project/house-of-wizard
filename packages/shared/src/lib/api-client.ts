import {
  clearAuthTokens,
  getStoredAccessToken,
  getStoredRefreshToken,
  hasStoredSession,
  setAuthTokens,
  type TokenPair,
} from '@house-of-wizard/shared/lib/token-storage'
import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'

export const AUTH_PATH = '/v1/auth'

const TIME_OUT = 5 * 60_000 // 5 minutes

interface ApiClientOptions {
  baseURL: string | undefined
  /** Called once the session cannot be renewed; the tokens are already gone. */
  onSessionLost: () => void
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean }

const isUnauthorized = (error: unknown) => (error as AxiosError).response?.status === 401

/**
 * The axios instance an app's services use. It sends the stored access token
 * as a Bearer header, and on a 401 renews the session once and replays the
 * request.
 */
export function createApiClient({ baseURL, onSessionLost }: ApiClientOptions): AxiosInstance {
  // Credentials carry the API's session cookie, which outlives the refresh token.
  const api = axios.create({ baseURL, timeout: TIME_OUT, withCredentials: true })

  api.interceptors.request.use((config) => {
    const accessToken = getStoredAccessToken()
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`
    }
    return config
  })

  async function refreshTokens(refreshToken: string): Promise<TokenPair | null> {
    try {
      const res = await api.post<TokenPair>(`${AUTH_PATH}/token/refresh`, {
        refresh_token: refreshToken,
      })
      return res.data
    } catch (error) {
      if (isUnauthorized(error)) return null
      throw error
    }
  }

  /** Trade the refresh token, or else the session cookie, for new tokens. */
  async function renewTokens() {
    const refreshToken = getStoredRefreshToken()
    const refreshed = refreshToken ? await refreshTokens(refreshToken) : null
    if (refreshed) {
      setAuthTokens(refreshed)
      return
    }

    const res = await api.post<TokenPair>(`${AUTH_PATH}/token`)
    setAuthTokens(res.data)
  }

  // One renewal at a time: requests that fail together wait on the same call.
  let renewing: Promise<void> | null = null

  function renewOnce() {
    renewing ??= renewTokens().finally(() => {
      renewing = null
    })
    return renewing
  }

  /** Renew the session and replay the request; null when the session is gone. */
  async function replayOnce(config: RetriableConfig): Promise<AxiosResponse | null> {
    if (config._retried) return null
    config._retried = true

    try {
      await renewOnce()
      return await api(config)
    } catch (error) {
      if (isUnauthorized(error)) return null
      throw error
    }
  }

  api.interceptors.response.use(undefined, async (error: AxiosError) => {
    if (error.code === 'ERR_NETWORK') {
      throw new Error('Network error')
    }

    const config = error.config as RetriableConfig | undefined
    const isAuthCall = config?.url?.startsWith(AUTH_PATH) ?? false

    // A 401 from an auth endpoint is its answer, not an expired token.
    if (!isUnauthorized(error) || !config || isAuthCall || !hasStoredSession()) {
      throw error
    }

    const replayed = await replayOnce(config)
    if (replayed) return replayed

    // The original error is thrown so callers can still read the API envelope.
    clearAuthTokens()
    onSessionLost()
    throw error
  })

  return api
}
