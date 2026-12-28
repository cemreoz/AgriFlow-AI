export type MetricStatus = 'normal' | 'warning' | 'critical' | 'optimal'

export type RecommendationStatus =
  | 'pending'
  | 'approved'
  | 'applied'
  | 'rejected'
  | 'postponed'
  | 'expired'

export type RecommendationPriority = 'yüksek' | 'orta' | 'düşük'

export type RecommendationCategory = 'energy' | 'irrigation' | 'climate' | 'other'

export interface Greenhouse {
  id: string
  name: string
  location: string
  areaM2: number
  crop: string
  growthStage: string
  temperature: number | null
  humidity: number | null
  health: MetricStatus
  blocks: GreenhouseBlock[]
}

export interface GreenhouseBlock {
  id: string
  name: string
  areaM2: number
  moisture: number | null
  lastIrrigation: string
  status: MetricStatus
  cropType?: string | null
}

export interface AIRecommendation {
  id: string
  greenhouseId: string
  title: string
  explanation: string
  reason: string
  sensorInputs: string[]
  estimatedSavingsTL: number | null
  yieldImpactPercent: number | null
  confidence: number | null
  validUntil: string
  priority: RecommendationPriority
  status: RecommendationStatus
  createdAt: string
  category: RecommendationCategory
  currency: string
}

export interface NotificationItem {
  id: string
  title: string
  message: string
  time: string
  read: boolean
  type: 'info' | 'warning' | 'success'
}

export interface ActivityItem {
  id: string
  time: string
  message: string
  type: 'ai' | 'system' | 'user'
}

export interface SensorInfo {
  id: string
  name: string
  value: string
  unit: string
  status: MetricStatus
  lastUpdate: string
  quality: number
  location: string
}

export interface TariffSettings {
  dayStart: number
  dayEnd: number
  peakStart: number
  peakEnd: number
}
