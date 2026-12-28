import { ConfigError, getApiBaseUrl } from './config'
import { translateApiMessage } from './errorMessages'
import { clearToken, getToken } from './tokenStorage'

export { configureApiClient, getApiBaseUrl } from './config'
export { clearToken, getToken, hydrateToken, setToken } from './tokenStorage'

const DEFAULT_TIMEOUT_MS = 15000

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

type UnauthorizedHandler = () => void

let unauthorizedHandler: UnauthorizedHandler | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

function readErrorMessage(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return 'İstek başarısız oldu.'
  const detail = (payload as { detail?: unknown }).detail
  if (typeof detail === 'string') return translateApiMessage(detail)
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (item && typeof item === 'object' && 'msg' in item) {
          return translateApiMessage(String((item as { msg: unknown }).msg))
        }
        return translateApiMessage(String(item))
      })
      .join(' ')
  }
  return 'İstek başarısız oldu.'
}

export function shouldEndSession(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

function isFormDataBody(body: RequestInit['body']): boolean {
  return typeof FormData !== 'undefined' && body instanceof FormData
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const headers = new Headers(options.headers)
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !isFormDataBody(options.body) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)

  let response: Response
  try {
    const url = `${getApiBaseUrl()}${path}`
    response = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal,
    })
  } catch (error) {
    if (error instanceof ConfigError) {
      throw new ApiError(0, error.message)
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError(0, 'İstek zaman aşımına uğradı. Bağlantınızı kontrol edip tekrar deneyin.')
    }
    throw new ApiError(0, 'API bağlantısı kurulamadı. Ağ bağlantınızı ve API adresini kontrol edin.')
  } finally {
    clearTimeout(timeout)
  }

  if (response.status === 401 && token) {
    await clearToken()
    unauthorizedHandler?.()
    throw new ApiError(401, 'Oturum sona erdi. Lütfen tekrar giriş yapın.')
  }

  if (!response.ok) {
    let payload: unknown = null
    try {
      payload = await response.json()
    } catch {
      payload = null
    }
    throw new ApiError(response.status, readErrorMessage(payload))
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export function toQuery(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  }
  const encoded = search.toString()
  return encoded ? `?${encoded}` : ''
}
