import assert from 'node:assert/strict'
import { afterEach, beforeEach, describe, it } from 'node:test'

import { configureApiClient, setToken } from './client.ts'
import { importMeasurementsCsv } from './endpoints.ts'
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
  await setToken('csv-token')
})

afterEach(async () => {
  await setToken(null)
})

describe('csv upload', () => {
  it('uploads a CSV blob with a .csv filename and maps row errors', async () => {
    let uploadedName = ''
    let uploadedType = ''
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      assert.equal(new Headers(init?.headers).get('Content-Type'), null)
      const body = init?.body
      assert.ok(body instanceof FormData)
      const file = body.get('file')
      assert.ok(file instanceof Blob)
      uploadedType = file.type
      uploadedName = 'name' in file ? String((file as File).name) : ''
      return new Response(
        JSON.stringify({
          imported: 0,
          failed: 1,
          errors: [{ row: 2, detail: 'sensor_type is required' }],
        }),
        { status: 200 },
      )
    }) as typeof fetch

    const result = await importMeasurementsCsv('gh-1', {
      uri: 'file:///tmp/data.csv',
      name: 'data.csv',
      mimeType: 'text/csv',
      file: new Blob(['sensor_type,value,unit,recorded_at\n'], { type: 'text/csv' }),
    })

    assert.equal(uploadedType, 'text/csv')
    assert.equal(uploadedName, 'data.csv')
    assert.equal(result.failed, 1)
    assert.equal(result.errors[0]?.detail, 'Sensör türü zorunludur.')
  })

  it('adds a .csv filename when the picked name has no extension', async () => {
    let uploadedName = ''
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const file = (init?.body as FormData).get('file')
      uploadedName = file && typeof file === 'object' && 'name' in file ? String((file as File).name) : ''
      return new Response(JSON.stringify({ imported: 1, failed: 0, errors: [] }), { status: 200 })
    }) as typeof fetch

    await importMeasurementsCsv('gh-1', {
      uri: 'file:///tmp/data',
      name: 'data',
      file: new Blob(['ok'], { type: '' }),
    })

    assert.equal(uploadedName, 'measurements.csv')
  })
})
