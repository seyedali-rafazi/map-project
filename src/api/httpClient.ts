import { API_BASE_URL } from './config'

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly details?: unknown

  constructor(
    message: string,
    status: number,
    options?: { code?: string; details?: unknown }
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = options?.code
    this.details = options?.details
  }
}

export type QueryParamValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | Array<string | number>

export interface HttpRequestOptions {
  params?: Record<string, QueryParamValue>
  headers?: Record<string, string>
  signal?: AbortSignal
}

type AuthTokenProvider = () => string | null | undefined

let authTokenProvider: AuthTokenProvider | null = null

/**
 * Registers a token getter for authenticated backend requests (e.g. JWT Bearer token).
 */
export function setAuthTokenProvider(provider: AuthTokenProvider | null): void {
  authTokenProvider = provider
}

function buildUrl(
  path: string,
  params?: Record<string, QueryParamValue>
): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const base = `${API_BASE_URL}${normalizedPath}`

  if (!params) return base

  const searchParams = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    if (Array.isArray(value)) {
      if (value.length > 0) {
        searchParams.set(key, value.join(','))
      }
    } else {
      searchParams.set(key, String(value))
    }
  }

  const qs = searchParams.toString()
  return qs ? `${base}?${qs}` : base
}

async function parseErrorBody(response: Response): Promise<{
  message: string
  code?: string
  details?: unknown
}> {
  const fallbackMessage = `HTTP ${response.status} ${response.statusText || 'Request failed'}`
  const contentType = response.headers.get('content-type') || ''

  try {
    if (contentType.includes('application/json')) {
      const body = (await response.json()) as Record<string, unknown>
      const message =
        typeof body.message === 'string'
          ? body.message
          : typeof body.detail === 'string'
          ? body.detail
          : typeof body.error === 'string'
          ? body.error
          : fallbackMessage
      return {
        message,
        code: typeof body.code === 'string' ? body.code : undefined,
        details: body,
      }
    }
    const text = await response.text()
    return { message: text.trim() || fallbackMessage }
  } catch {
    return { message: fallbackMessage }
  }
}

async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  options?: HttpRequestOptions
): Promise<T> {
  const url = buildUrl(path, options?.params)
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options?.headers,
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  const token = authTokenProvider?.()
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: options?.signal,
  })

  if (!response.ok) {
    const parsed = await parseErrorBody(response)
    throw new ApiError(parsed.message, response.status, {
      code: parsed.code,
      details: parsed.details,
    })
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export const httpClient = {
  get: <T>(path: string, options?: HttpRequestOptions) =>
    request<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: HttpRequestOptions) =>
    request<T>('POST', path, body, options),
  put: <T>(path: string, body?: unknown, options?: HttpRequestOptions) =>
    request<T>('PUT', path, body, options),
  patch: <T>(path: string, body?: unknown, options?: HttpRequestOptions) =>
    request<T>('PATCH', path, body, options),
  delete: <T>(path: string, options?: HttpRequestOptions) =>
    request<T>('DELETE', path, undefined, options),
}
