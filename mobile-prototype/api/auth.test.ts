import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { configureApiClient, getToken, setToken } from './client.ts'
import { fetchCurrentUser, loginUser } from './endpoints.ts'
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
  await setToken(null)
})

afterEach(async () => {
  await setToken(null)
})

describe('auth flow', () => {
  it('stores token after login and loads current user', async () => {
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url.endsWith('/api/v1/auth/login')) {
        return new Response(
          JSON.stringify({
            access_token: 'login-token',
            token_type: 'bearer',
            user: {
              id: 'user-1',
              full_name: 'Stage 12',
              email: 'stage12@example.com',
              is_active: true,
              created_at: '2026-12-01T10:00:00Z',
            },
          }),
          { status: 200 },
        )
      }
      const authorization = new Headers(init?.headers).get('Authorization')
      assert.equal(authorization, 'Bearer login-token')
      return new Response(
        JSON.stringify({
          id: 'user-1',
          full_name: 'Stage 12',
          email: 'stage12@example.com',
          is_active: true,
          created_at: '2026-12-01T10:00:00Z',
        }),
        { status: 200 },
      )
    }) as typeof fetch

    const result = await loginUser({ email: 'stage12@example.com', password: 'password1' })
    await setToken(result.access_token)
    const me = await fetchCurrentUser()
    assert.equal(getToken(), 'login-token')
    assert.equal(me.email, 'stage12@example.com')
  })

  it('does not keep a token after failed login', async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ detail: 'Invalid email or password' }), { status: 401 })) as typeof fetch

    await assert.rejects(() => loginUser({ email: 'bad@example.com', password: 'wrongpass' }))
    assert.equal(getToken(), null)
  })
})
