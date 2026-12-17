export type AuthTokenProvider = () => string | null | undefined

let authTokenProvider: AuthTokenProvider | null = null

/**
 * Registers a token getter for authenticated backend requests (e.g. JWT Bearer token).
 */
export function setAuthTokenProvider(provider: AuthTokenProvider | null): void {
  authTokenProvider = provider
}

export function getAuthToken(): string | null | undefined {
  return authTokenProvider?.()
}
