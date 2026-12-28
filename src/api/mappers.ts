import type { Greenhouse, GreenhouseBlock } from '../types'
import type { BlockPublic, GreenhousePublic, MeasurementPublic } from './types'

export function toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function latestMeasurement(
  measurements: MeasurementPublic[],
  sensorType: MeasurementPublic['sensor_type'],
  blockId?: string | null,
): MeasurementPublic | undefined {
  return measurements
    .filter((item) => item.sensor_type === sensorType && (blockId === undefined || item.block_id === blockId))
    .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime())[0]
}

export function mapBlock(block: BlockPublic, measurements: MeasurementPublic[] = []): GreenhouseBlock {
  const moisture = latestMeasurement(measurements, 'soil_moisture', block.id)
  return {
    id: block.id,
    name: block.name,
    areaM2: toNumber(block.area) ?? 0,
    moisture: toNumber(moisture?.value) ?? 0,
    lastIrrigation: block.last_irrigation_at
      ? new Date(block.last_irrigation_at).toLocaleString('tr-TR')
      : 'Kayıt yok',
    status: block.status,
  }
}

export function mapGreenhouse(
  greenhouse: GreenhousePublic,
  blocks: BlockPublic[] = [],
  measurements: MeasurementPublic[] = [],
): Greenhouse {
  const temperature = latestMeasurement(measurements, 'temperature')
  const humidity = latestMeasurement(measurements, 'humidity')
  return {
    id: greenhouse.id,
    name: greenhouse.name,
    location: greenhouse.location,
    areaM2: toNumber(greenhouse.area) ?? 0,
    crop: greenhouse.crop_type,
    growthStage: greenhouse.growth_stage ?? 'Belirtilmedi',
    temperature: toNumber(temperature?.value) ?? 0,
    humidity: toNumber(humidity?.value) ?? 0,
    health: greenhouse.status,
    blocks: blocks.map((block) => mapBlock(block, measurements)),
  }
}

export function formatDateTimeTR(value: string | null | undefined): string {
  if (!value) return '—'
  return new Date(value).toLocaleString('tr-TR')
}
