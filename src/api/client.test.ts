import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'
import {
  ApiError,
  apiRequest,
  configureApiClient,
  getToken,
  setToken,
  setUnauthorizedHandler,
} from './client.ts'

const store = new Map<string, string>()

beforeEach(() => {
  store.clear()
  configureApiClient({ baseUrl: 'http://api.test' })
  setUnauthorizedHandler(null)
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value)
      },
      removeItem: (key: string) => {
        store.delete(key)
      },
    },
  })
})

afterEach(() => {
  setToken(null)
})

describe('api client', () => {
  it('adds bearer token to requests', async () => {
    setToken('test-token')
    let authorization = ''
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      authorization = new Headers(init?.headers).get('Authorization') ?? ''
      return new Response(JSON.stringify({ ok: true }), { status: 200 })
    }) as typeof fetch

    await apiRequest('/api/v1/users/me')
    assert.equal(authorization, 'Bearer test-token')
  })

  it('clears session on 401', async () => {
    setToken('expired-token')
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
      assert.equal(error.message, 'Invalid email or password')
      return true
    })
    assert.equal(getToken(), null)
  })

  it('surfaces API error details', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ detail: 'Email already registered' }), { status: 409 })) as typeof fetch

    await assert.rejects(() => apiRequest('/api/v1/auth/register', { method: 'POST', body: '{}' }), (error: unknown) => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.status, 409)
      assert.equal(error.message, 'Email already registered')
      return true
    })
  })
})
