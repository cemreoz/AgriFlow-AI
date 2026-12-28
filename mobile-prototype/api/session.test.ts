import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { ApiError, shouldEndSession } from './client.ts'

describe('session restore', () => {
  it('ends the session only for real 401 errors', () => {
    assert.equal(shouldEndSession(new ApiError(401, 'Oturum sona erdi. Lütfen tekrar giriş yapın.')), true)
    assert.equal(shouldEndSession(new ApiError(0, 'API bağlantısı kurulamadı.')), false)
    assert.equal(shouldEndSession(new ApiError(500, 'İstek başarısız oldu.')), false)
    assert.equal(shouldEndSession(new Error('network')), false)
  })
})
