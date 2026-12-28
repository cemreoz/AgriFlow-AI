const TOKEN_KEY = 'agriflow-token'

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
let configuredBaseUrl: string | null = null

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler
}

export function configureApiClient(options: { baseUrl?: string }): void {
  configuredBaseUrl = options.baseUrl ?? null
}

export function getApiBaseUrl(): string {
  const base = configuredBaseUrl ?? import.meta.env.VITE_API_BASE_URL
  if (!base) {
    throw new ApiError(0, 'API adresi yapılandırılmamış.')
  }
  return base.replace(/\/$/, '')
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore storage errors */
  }
}

function readErrorMessage(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return 'İstek başarısız oldu.'
  const detail = (payload as { detail?: unknown }).detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (item && typeof item === 'object' && 'msg' in item) {
          return String((item as { msg: unknown }).msg)
        }
        return String(item)
      })
      .join(' ')
  }
  return 'İstek başarısız oldu.'
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, { ...options, headers })
  } catch {
    throw new ApiError(0, 'API bağlantısı kurulamadı.')
  }

  if (response.status === 401 && token) {
    setToken(null)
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
