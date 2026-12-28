import type { AIRecommendation, Greenhouse, GreenhouseBlock } from '../types'
import type {
  BlockPublic,
  GreenhousePublic,
  MeasurementPublic,
  MeasurementSource,
  RecommendationPublic,
  SensorType,
} from './types'

export function toNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

export function latestMeasurement(
  measurements: MeasurementPublic[],
  sensorType: SensorType,
  blockId?: string | null,
): MeasurementPublic | undefined {
  return measurements
    .filter((item) => item.sensor_type === sensorType && (blockId === undefined || item.block_id === blockId))
    .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime())[0]
}

export function formatDateTimeTR(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('tr-TR')
}

export function formatMoney(value: string | number | null | undefined, currency?: string | null): string {
  if (value === null || value === undefined || value === '') return 'Hesaplanamadı'
  const parsed = toNumber(value)
  if (parsed === null) return 'Hesaplanamadı'
  const unit = currency && currency !== 'TRY' ? ` ${currency}` : ' TL'
  return `${parsed.toLocaleString('tr-TR')}${unit}`
}

export function sourceLabel(source: MeasurementSource): string {
  if (source === 'csv') return 'CSV içe aktarma'
  if (source === 'demo') return 'Demo veri'
  return 'Manuel kayıt'
}

export function sensorTypeLabel(type: SensorType): string {
  const labels: Record<SensorType, string> = {
    temperature: 'Sıcaklık',
    humidity: 'Bağıl nem',
    co2: 'CO₂',
    soil_moisture: 'Toprak nemi',
    vpd: 'VPD',
    energy_kwh: 'Enerji',
    water_m3: 'Su',
  }
  return labels[type]
}

export function mapBlock(block: BlockPublic, measurements: MeasurementPublic[] = []): GreenhouseBlock {
  const moisture = latestMeasurement(measurements, 'soil_moisture', block.id)
  return {
    id: block.id,
    name: block.name,
    areaM2: toNumber(block.area) ?? 0,
    moisture: toNumber(moisture?.value),
    lastIrrigation: block.last_irrigation_at ? formatDateTimeTR(block.last_irrigation_at) : 'Kayıt yok',
    status: block.status,
    cropType: block.crop_type,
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
    temperature: toNumber(temperature?.value),
    humidity: toNumber(humidity?.value),
    health: greenhouse.status,
    blocks: blocks.map((block) => mapBlock(block, measurements)),
  }
}

export function mapRecommendation(item: RecommendationPublic): AIRecommendation {
  return {
    id: item.id,
    greenhouseId: item.greenhouse_id,
    title: item.title,
    explanation: item.description,
    reason: item.reason ?? 'Neden belirtilmedi.',
    sensorInputs: item.sensor_inputs,
    estimatedSavingsTL: toNumber(item.estimated_savings),
    yieldImpactPercent: toNumber(item.yield_impact_percent),
    confidence: item.confidence,
    validUntil: item.valid_until ? formatDateTimeTR(item.valid_until) : 'Belirtilmedi',
    priority: item.priority,
    status: item.status,
    createdAt: formatDateTimeTR(item.created_at),
    category: item.category,
    currency: item.currency,
  }
}
