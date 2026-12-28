import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { translateApiMessage } from './errorMessages.ts'

describe('error messages', () => {
  it('maps backend auth and greenhouse errors to Turkish', () => {
    assert.equal(translateApiMessage('Invalid email or password'), 'E-posta veya parola hatalı.')
    assert.equal(translateApiMessage('Greenhouse not found'), 'Sera bulunamadı.')
    assert.equal(translateApiMessage('Only CSV files are allowed'), 'Yalnızca CSV dosyaları yüklenebilir.')
  })

  it('maps validation and CSV row errors to Turkish', () => {
    assert.equal(translateApiMessage('Value error, email is invalid'), 'E-posta adresi geçersiz.')
    assert.equal(translateApiMessage('name cannot be empty'), 'Ad boş olamaz.')
    assert.equal(translateApiMessage('sensor_type is required'), 'Sensör türü zorunludur.')
  })

  it('keeps unknown messages unchanged', () => {
    assert.equal(translateApiMessage('Beklenmeyen durum'), 'Beklenmeyen durum')
  })
})
