import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { ApiError, apiRequest, configureApiClient, getToken, setToken, setUnauthorizedHandler } from './client.ts'
import { configureTokenStorage } from './tokenStorage.ts'

const store = new Map<string, string>()

beforeEach(async () => {
  store.clear()
  configureApiClient({ baseUrl: 'http://api.test' })
  configureTokenStorage({
    getItem: async (key) => store.get(key) ?? null,
    setItem: async (key, value) => {
      store.set(key, value)
    },
    removeItem: async (key) => {
      store.delete(key)
    },
  })
  setUnauthorizedHandler(null)
  await setToken(null)
})

afterEach(async () => {
  await setToken(null)
})

describe('api client', () => {
  it('adds bearer token to requests', async () => {
    await setToken('test-token')
    let authorization = ''
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      authorization = new Headers(init?.headers).get('Authorization') ?? ''
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }) as typeof fetch

    await apiRequest('/api/v1/users/me')
    assert.equal(authorization, 'Bearer test-token')
  })

  it('does not set JSON content type for multipart bodies', async () => {
    let contentType: string | null = 'unset'
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      contentType = new Headers(init?.headers).get('Content-Type')
      return new Response(JSON.stringify({ imported: 1, failed: 0, errors: [] }), { status: 200 })
    }) as typeof fetch

    const body = new FormData()
    body.append('file', new Blob(['a,b'], { type: 'text/csv' }), 'data.csv')
    await apiRequest('/api/v1/greenhouses/1/measurements/import-csv', { method: 'POST', body })
    assert.equal(contentType, null)
  })

  it('clears session on 401', async () => {
    await setToken('expired-token')
    let loggedOut = false
    setUnauthorizedHandler(() => {
      loggedOut = true
    })
    globalThis.fetch = (async () => new Response(JSON.stringify({ detail: 'unauthorized' }), { status: 401 })) as typeof fetch

    await assert.rejects(() => apiRequest('/api/v1/users/me'), (error: unknown) => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.status, 401)
      return true
    })
    assert.equal(getToken(), null)
    assert.equal(loggedOut, true)
  })

  it('keeps login 401 details when no session token exists', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ detail: 'Invalid email or password' }), { status: 401 })) as typeof fetch

    await assert.rejects(() => apiRequest('/api/v1/auth/login', { method: 'POST', body: '{}' }), (error: unknown) => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.status, 401)
      assert.equal(error.message, 'E-posta veya parola hatalı.')
      return true
    })
    assert.equal(getToken(), null)
  })

  it('keeps the session token when the API cannot be reached', async () => {
    await setToken('persisted-token')
    let loggedOut = false
    setUnauthorizedHandler(() => {
      loggedOut = true
    })
    globalThis.fetch = (async () => {
      throw new TypeError('Failed to fetch')
    }) as typeof fetch

    await assert.rejects(() => apiRequest('/api/v1/users/me'), (error: unknown) => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.status, 0)
      return true
    })
    assert.equal(getToken(), 'persisted-token')
    assert.equal(loggedOut, false)
  })

  it('keeps the session token on non-401 API errors', async () => {
    await setToken('persisted-token')
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ detail: 'Greenhouse not found' }), { status: 404 })) as typeof fetch

    await assert.rejects(() => apiRequest('/api/v1/greenhouses/missing'), (error: unknown) => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.status, 404)
      assert.equal(error.message, 'Sera bulunamadı.')
      return true
    })
    assert.equal(getToken(), 'persisted-token')
  })

  it('surfaces timeout errors', async () => {
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      await new Promise((_, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const error = new Error('Aborted')
          error.name = 'AbortError'
          reject(error)
        })
      })
      return new Response()
    }) as typeof fetch

    await assert.rejects(() => apiRequest('/api/v1/users/me', { timeoutMs: 10 }), (error: unknown) => {
      assert.ok(error instanceof ApiError)
      assert.match(error.message, /zaman aşımı/)
      return true
    })
  })
})
