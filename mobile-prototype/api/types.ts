export type HealthStatus = 'optimal' | 'normal' | 'warning' | 'critical'
export type SensorType =
  | 'temperature'
  | 'humidity'
  | 'co2'
  | 'soil_moisture'
  | 'vpd'
  | 'energy_kwh'
  | 'water_m3'
export type MeasurementSource = 'csv' | 'demo' | 'manual'
export type RecommendationStatus =
  | 'pending'
  | 'approved'
  | 'applied'
  | 'rejected'
  | 'postponed'
  | 'expired'
export type RecommendationPriority = 'yüksek' | 'orta' | 'düşük'
export type RecommendationCategory = 'energy' | 'irrigation' | 'climate' | 'other'

export interface UserPublic {
  id: string
  full_name: string
  email: string
  is_active: boolean
  created_at: string
}

export interface AuthResponse {
  access_token: string
  token_type: string
  user: UserPublic
}

export interface GreenhousePublic {
  id: string
  user_id: string
  name: string
  location: string
  area: string | number
  crop_type: string
  growth_stage: string | null
  status: HealthStatus
  created_at: string
  updated_at: string
}

export interface GreenhouseWrite {
  name: string
  location: string
  area: string
  crop_type: string
  growth_stage?: string | null
  status?: HealthStatus
}

export interface BlockPublic {
  id: string
  greenhouse_id: string
  name: string
  area: string | number
  crop_type: string | null
  status: HealthStatus
  last_irrigation_at: string | null
  created_at: string
  updated_at: string
}

export interface BlockWrite {
  name: string
  area: string
  crop_type?: string | null
  status?: HealthStatus
  last_irrigation_at?: string | null
}

export interface MeasurementPublic {
  id: string
  greenhouse_id: string
  block_id: string | null
  sensor_type: SensorType
  value: string | number
  unit: string
  recorded_at: string
  source: MeasurementSource
}

export interface CsvImportResult {
  imported: number
  failed: number
  errors: { row: number; detail: string }[]
}

export interface TariffPublic {
  id: string
  user_id: string
  greenhouse_id: string | null
  tariff_name: string
  tariff_type: string
  unit_price: string | number | null
  day_price: string | number
  peak_price: string | number
  night_price: string | number
  currency: string
  day_start: number
  day_end: number
  peak_start: number
  peak_end: number
  created_at: string
  updated_at: string
}

export interface TariffWrite {
  tariff_name: string
  tariff_type?: string
  greenhouse_id?: string | null
  unit_price?: string | null
  day_price: string
  peak_price: string
  night_price: string
  currency?: string
  day_start?: number
  day_end?: number
  peak_start?: number
  peak_end?: number
}

export interface SavingsSummary {
  greenhouse_id: string
  period_start: string
  period_end: string
  energy_consumption_kwh: string | number
  energy_cost: string | number | null
  energy_currency: string | null
  water_consumption_m3: string | number
  water_cost: string | number | null
  estimated_savings: string | number | null
  estimated_savings_currency: string | null
  data_source: string
  calculation_notes: string[]
  tariff_id: string | null
}

export interface DailySavingsRow {
  date: string
  energy_consumption_kwh: string | number
  energy_cost: string | number | null
  water_consumption_m3: string | number
  water_cost: string | number | null
}

export interface DailySavingsResponse {
  greenhouse_id: string
  period_start: string
  period_end: string
  energy_currency: string | null
  days: DailySavingsRow[]
  calculation_notes: string[]
}

export interface RecommendationPublic {
  id: string
  greenhouse_id: string
  block_id: string | null
  title: string
  description: string
  reason: string | null
  category: RecommendationCategory
  priority: RecommendationPriority
  status: RecommendationStatus
  estimated_savings: string | number
  currency: string
  yield_impact_percent: string | number | null
  confidence: number | null
  valid_until: string | null
  sensor_inputs: string[]
  created_at: string
  updated_at: string
}

export interface RecommendationGenerateResult {
  greenhouse_id: string
  created_count: number
  existing_count: number
  recommendations: RecommendationPublic[]
}

export interface CsvUploadFile {
  uri: string
  name: string
  mimeType?: string | null
  file?: Blob
}
