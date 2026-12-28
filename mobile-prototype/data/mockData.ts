import type {
  ActivityItem,
  AIRecommendation,
  Greenhouse,
  NotificationItem,
  SensorInfo,
  TariffSettings,
} from '@/types'

export const defaultTariffSettings: TariffSettings = {
  dayStart: 6,
  dayEnd: 17,
  peakStart: 17,
  peakEnd: 22,
}

export const greenhouses: Greenhouse[] = [
  {
    id: 'gh-1',
    name: 'Sera A — Domates',
    location: 'Antalya, Kumluca',
    areaM2: 12500,
    crop: 'Domates',
    growthStage: 'Meyve bağlama',
    temperature: 24.5,
    humidity: 68,
    health: 'optimal',
    blocks: [
      { id: 'b1', name: 'Blok 1', areaM2: 2500, moisture: 42, lastIrrigation: '11:30', status: 'normal' },
      { id: 'b2', name: 'Blok 2', areaM2: 2500, moisture: 38, lastIrrigation: '11:45', status: 'optimal' },
      { id: 'b3', name: 'Blok 3', areaM2: 2500, moisture: 35, lastIrrigation: '12:00', status: 'warning' },
      { id: 'b4', name: 'Blok 4', areaM2: 2500, moisture: 40, lastIrrigation: '12:15', status: 'normal' },
      { id: 'b5', name: 'Blok 5', areaM2: 2500, moisture: 44, lastIrrigation: '12:30', status: 'optimal' },
    ],
  },
  {
    id: 'gh-2',
    name: 'Sera B — Salatalık',
    location: 'Antalya, Manavgat',
    areaM2: 8200,
    crop: 'Salatalık',
    growthStage: 'Vejetatif büyüme',
    temperature: 23.8,
    humidity: 72,
    health: 'normal',
    blocks: [
      { id: 'b6', name: 'Blok A', areaM2: 2050, moisture: 45, lastIrrigation: '10:00', status: 'normal' },
      { id: 'b7', name: 'Blok B', areaM2: 2050, moisture: 41, lastIrrigation: '10:20', status: 'normal' },
      { id: 'b8', name: 'Blok C', areaM2: 2050, moisture: 36, lastIrrigation: '10:40', status: 'warning' },
      { id: 'b9', name: 'Blok D', areaM2: 2050, moisture: 43, lastIrrigation: '11:00', status: 'optimal' },
    ],
  },
  {
    id: 'gh-3',
    name: 'Sera C — Biber',
    location: 'Mersin, Erdemli',
    areaM2: 5600,
    crop: 'Dolma biber',
    growthStage: 'Çiçeklenme',
    temperature: 25.1,
    humidity: 65,
    health: 'warning',
    blocks: [
      { id: 'b10', name: 'Kuzey', areaM2: 2800, moisture: 33, lastIrrigation: '09:30', status: 'warning' },
      { id: 'b11', name: 'Güney', areaM2: 2800, moisture: 37, lastIrrigation: '09:50', status: 'normal' },
    ],
  },
]

export const overviewMetrics = {
  temperature: { value: 24.5, unit: '°C', status: 'optimal' as const, trend: 0.3 },
  humidity: { value: 68, unit: '%', status: 'normal' as const, trend: -1.2 },
  co2: { value: 850, unit: 'ppm', status: 'normal' as const, trend: 12 },
  vpd: { value: 0.95, unit: 'kPa', status: 'optimal' as const, trend: 0.02 },
  dailyEnergyKwh: { value: 185, unit: 'kWh', status: 'normal' as const, trend: -4.2 },
  estimatedEnergyCost: { value: 542, unit: 'TL', status: 'normal' as const, trend: -3.1 },
  waterDaily: { value: 3.2, unit: 'm³', status: 'optimal' as const, trend: -0.2 },
}

export const energyChartData = [
  { label: '00', kWh: 8 },
  { label: '04', kWh: 7 },
  { label: '08', kWh: 12 },
  { label: '12', kWh: 18 },
  { label: '16', kWh: 22 },
  { label: '18', kWh: 35 },
  { label: '20', kWh: 38 },
  { label: '22', kWh: 25 },
]

export const waterChartData = [
  { label: 'Pzt', value: 3.1 },
  { label: 'Sal', value: 3.4 },
  { label: 'Çar', value: 3.0 },
  { label: 'Per', value: 3.2 },
  { label: 'Cum', value: 2.9 },
  { label: 'Cmt', value: 2.7 },
  { label: 'Paz', value: 3.2 },
]

export const defaultRecommendations: AIRecommendation[] = [
  {
    id: 'rec-1',
    greenhouseId: 'gh-1',
    category: 'energy',
    currency: 'TRY',
    title: 'Pik saat öncesi ısıtma ve sulama optimizasyonu',
    explanation:
      'Elektrik tarifesi yükselmeden önce ısıtma sıcaklığını 1°C azaltın ve sulamayı 22:30\'a kaydırın.',
    reason: 'Pik tarife 17:00\'da başlıyor; mevcut set noktası gece planına göre yüksek.',
    sensorInputs: ['Sıcaklık sensörü', 'Nem sensörü', 'Elektrik tarifesi', 'Toprak nemi Blok 3'],
    estimatedSavingsTL: 1450,
    yieldImpactPercent: 0,
    confidence: 91,
    validUntil: '22:00',
    priority: 'yüksek',
    status: 'pending',
    createdAt: '18:45',
  },
  {
    id: 'rec-2',
    greenhouseId: 'gh-1',
    category: 'climate',
    currency: 'TRY',
    title: 'Sabah havalandırma penceresi',
    explanation: '06:30–07:15 arası kademeli havalandırma ile VPD’yi 1.0 kPa altında tutun.',
    reason: 'Sabah VPD yükselişi bitki stresi riski oluşturuyor.',
    sensorInputs: ['CO₂', 'VPD hesabı', 'Dış hava sıcaklığı'],
    estimatedSavingsTL: 320,
    yieldImpactPercent: 0.2,
    confidence: 84,
    validUntil: '07:30',
    priority: 'orta',
    status: 'pending',
    createdAt: '06:10',
  },
  {
    id: 'rec-3',
    greenhouseId: 'gh-1',
    category: 'energy',
    currency: 'TRY',
    title: 'Gece set noktası düşürme',
    explanation: '22:00 sonrası ısıtma set noktasını 19°C’ye çekerek gece tüketimini azaltın.',
    reason: 'Gece tarifesi düşük; agresif ısıtma gereksiz tüketim yaratıyor.',
    sensorInputs: ['İklim bilgisayarı', 'Tüketim geçmişi'],
    estimatedSavingsTL: 890,
    yieldImpactPercent: 0,
    confidence: 88,
    validUntil: '23:59',
    priority: 'yüksek',
    status: 'approved',
    createdAt: 'Dün 21:00',
  },
  {
    id: 'rec-4',
    greenhouseId: 'gh-1',
    category: 'irrigation',
    currency: 'TRY',
    title: 'Blok 3 ek sulama',
    explanation: 'Toprak nemi eşiğin altında; 14:00’te 8 dakikalık ek sulama önerilir.',
    reason: 'Blok 3 toprak nemi %35 — eşik %38.',
    sensorInputs: ['Toprak nemi Blok 3', 'Son sulama kaydı'],
    estimatedSavingsTL: 0,
    yieldImpactPercent: -0.1,
    confidence: 76,
    validUntil: '14:30',
    priority: 'orta',
    status: 'applied',
    createdAt: '13:20',
  },
  {
    id: 'rec-5',
    greenhouseId: 'gh-1',
    category: 'climate',
    currency: 'TRY',
    title: 'CO₂ dozajı azaltma',
    explanation: 'Güneş radyasyonu düşük; CO₂ dozajını %15 azaltarak maliyeti düşürün.',
    reason: 'PAR seviyesi hedefin altında; fotosentez ihtiyacı düşük.',
    sensorInputs: ['CO₂', 'PAR', 'Üretim takvimi'],
    estimatedSavingsTL: 210,
    yieldImpactPercent: 0,
    confidence: 72,
    validUntil: '12:00',
    priority: 'düşük',
    status: 'expired',
    createdAt: 'Dün 08:00',
  },
]

export const notifications: NotificationItem[] = [
  { id: 'n1', title: 'Yeni AI önerisi', message: 'Pik saat öncesi optimizasyon hazır.', time: '5 dk önce', read: false, type: 'info' },
  { id: 'n2', title: 'Blok 3 nem uyarısı', message: 'Toprak nemi %35 — eşik değerinin altında.', time: '32 dk önce', read: false, type: 'warning' },
  { id: 'n3', title: 'Enerji tasarrufu', message: 'Bugün tahmini tasarruf: 1.450 TL.', time: '1 sa önce', read: true, type: 'success' },
  { id: 'n4', title: 'Sensör senkron', message: 'Sensör veri seti güncellendi.', time: '2 sa önce', read: true, type: 'info' },
]

export const recentActivity: ActivityItem[] = [
  { id: 'a1', time: '18:45', message: 'AI Karar Merkezi: yeni öneri oluşturuldu.', type: 'ai' },
  { id: 'a2', time: '17:30', message: 'Pik tarife dönemi başladı.', type: 'system' },
  { id: 'a3', time: '14:15', message: 'Blok 3 sulama planı uygulandı.', type: 'system' },
  { id: 'a4', time: '11:20', message: 'Ayşe Yılmaz: rapor aralığı güncellendi.', type: 'user' },
]

export const sensors: SensorInfo[] = [
  { id: 's1', name: 'Sıcaklık sensörü', value: '24.5', unit: '°C', status: 'optimal', lastUpdate: '18:52', quality: 98, location: 'Sera A — orta hat' },
  { id: 's2', name: 'Nem sensörü', value: '68', unit: '%', status: 'normal', lastUpdate: '18:52', quality: 97, location: 'Sera A — orta hat' },
  { id: 's3', name: 'CO₂ sensörü', value: '850', unit: 'ppm', status: 'normal', lastUpdate: '18:51', quality: 95, location: 'Sera A — kuzey' },
]

export const systemIntegrations = [
  { id: 'gateway', name: 'IoT ağ geçidi', statusText: 'Yapılandırılmadı', detail: 'Bağlantı ayarlarından tanımlanabilir' },
  { id: 'priva', name: 'Priva iklim bilgisayarı', statusText: 'Bağlı değil', detail: 'Entegrasyon henüz kurulmadı' },
  { id: 'ridder', name: 'Ridder kontrol ünitesi', statusText: 'Bağlı değil', detail: 'Entegrasyon henüz kurulmadı' },
]

export function buildHourlySchedule(tariff: TariffSettings) {
  return Array.from({ length: 24 }, (_, h) => {
    const type = getTariffType(h, tariff)
    const tariffTL = type === 'gündüz' ? 3.2 : type === 'pik' ? 4.8 : 2.1
    return {
      hour: h,
      label: `${h.toString().padStart(2, '0')}:00`,
      tariff: type,
      tariffTL,
      heating: h >= 22 || h < 6 ? 19 : h >= tariff.peakStart && h < tariff.peakEnd ? 20.5 : 24,
      ventilation: h >= 10 && h <= 15 ? 80 : h >= 6 && h < 22 ? 45 : 20,
      irrigation: h === 6 || h === 12 || h === 18 ? 100 : h === 22 ? 60 : 0,
    }
  })
}

export function getTariffType(h: number, t: TariffSettings): 'gündüz' | 'pik' | 'gece' {
  if (h >= t.peakStart && h < t.peakEnd) return 'pik'
  if (t.dayStart < t.dayEnd) {
    if (h >= t.dayStart && h < t.dayEnd) return 'gündüz'
    return 'gece'
  }
  if (h >= t.dayStart || h < t.dayEnd) return 'gündüz'
  return 'gece'
}

export const energySummary = {
  dailyKwh: 185,
  dailyCostTL: 542,
  estimatedSavingsTL: 1450,
  costPerKg: 12.4,
  planKwh: 210,
  aiKwh: 185,
  planCost: 628,
  aiCost: 542,
}

export const waterSummary = {
  dailyM3: 3.2,
  weeklyM3: 21.5,
  savingsM3: 0.4,
  savingsPercent: 11,
  nextIrrigation: '22:30',
}

export const historyClimate = Array.from({ length: 14 }, (_, i) => ({
  label: `${i + 1} Ara`,
  sıcaklık: 23 + ((i * 7) % 5) * 0.4,
  nem: 62 + ((i * 3) % 8),
}))

export const historyEnergy = Array.from({ length: 14 }, (_, i) => ({
  label: `${i + 1} Ara`,
  kWh: 170 + ((i * 11) % 35),
}))

export const historyWater = Array.from({ length: 14 }, (_, i) => ({
  label: `${i + 1} Ara`,
  m3: 2.8 + ((i * 5) % 8) * 0.1,
}))

export const reportCards = [
  { id: 'r1', title: 'Enerji Raporu', desc: 'Günlük ve aylık tüketim özeti', updated: '02 Ara 2026' },
  { id: 'r2', title: 'Su Raporu', desc: 'Sulama hacmi ve tasarruf analizi', updated: '02 Ara 2026' },
  { id: 'r3', title: 'Üretim Maliyeti', desc: 'TL/kg ve enerji maliyet dağılımı', updated: '01 Ara 2026' },
  { id: 'r4', title: 'AI Performansı', desc: 'Öneri kabul oranı ve tasarruf özeti', updated: '02 Ara 2026' },
]

export const profileUser = {
  name: 'Mehmet Kaya',
  role: 'Sera İşletme Müdürü',
  email: 'mehmet.kaya@ornek-tarim.com',
  company: 'Örnek Tarım A.Ş.',
}