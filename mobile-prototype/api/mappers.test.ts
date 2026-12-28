import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { formatMoney, mapGreenhouse, mapRecommendation, toNumber } from './mappers.ts'
import type { GreenhousePublic, RecommendationPublic } from './types.ts'

describe('mappers', () => {
  it('converts decimal strings to numbers', () => {
    assert.equal(toNumber('12.50'), 12.5)
    assert.equal(toNumber(null), null)
    assert.equal(toNumber('abc'), null)
  })

  it('maps backend greenhouse fields to mobile fields', () => {
    const greenhouse: GreenhousePublic = {
      id: 'gh-1',
      user_id: 'user-1',
      name: 'Test Sera',
      location: 'Antalya',
      area: '1250.50',
      crop_type: 'Domates',
      growth_stage: 'Fide',
      status: 'warning',
      created_at: '2026-12-01T10:00:00Z',
      updated_at: '2026-12-01T10:00:00Z',
    }

    const mapped = mapGreenhouse(greenhouse, [
      {
        id: 'b-1',
        greenhouse_id: 'gh-1',
        name: 'Blok 1',
        area: '250.25',
        crop_type: 'Domates',
        status: 'normal',
        last_irrigation_at: null,
        created_at: '2026-12-01T10:00:00Z',
        updated_at: '2026-12-01T10:00:00Z',
      },
    ])

    assert.equal(mapped.areaM2, 1250.5)
    assert.equal(mapped.crop, 'Domates')
    assert.equal(mapped.growthStage, 'Fide')
    assert.equal(mapped.health, 'warning')
    assert.equal(mapped.blocks[0]?.areaM2, 250.25)
    assert.equal(mapped.temperature, null)
  })

  it('does not treat missing water cost as zero', () => {
    assert.equal(formatMoney(null), 'Hesaplanamadı')
    assert.equal(formatMoney('0'), '0 TL')
  })

  it('maps recommendation description to explanation', () => {
    const item: RecommendationPublic = {
      id: 'rec-1',
      greenhouse_id: 'gh-1',
      block_id: null,
      title: 'Sulama',
      description: 'Akşam sula',
      reason: 'Nem düşük',
      category: 'irrigation',
      priority: 'orta',
      status: 'pending',
      estimated_savings: '12.5',
      currency: 'TRY',
      yield_impact_percent: null,
      confidence: 80,
      valid_until: null,
      sensor_inputs: ['soil_moisture'],
      created_at: '2026-12-01T10:00:00Z',
      updated_at: '2026-12-01T10:00:00Z',
    }
    const mapped = mapRecommendation(item)
    assert.equal(mapped.explanation, 'Akşam sula')
    assert.equal(mapped.estimatedSavingsTL, 12.5)
    assert.equal(mapped.greenhouseId, 'gh-1')
  })
})
