import type { MetricStatus } from '../types'

export function cn(...classes: (string | false | undefined)[]): string {
  return classes.filter(Boolean).join(' ')
}

export function formatDateTR(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('tr-TR', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date)
}

export function formatNumberTR(value: number, decimals = 0): string {
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatCurrencyTL(value: number): string {
  return `${formatNumberTR(value)} TL`
}

export function statusLabel(status: MetricStatus): string {
  const map: Record<MetricStatus, string> = {
    normal: 'Normal',
    optimal: 'Optimal',
    warning: 'Uyarı',
    critical: 'Kritik',
  }
  return map[status]
}

export function statusColors(status: MetricStatus): string {
  const map: Record<MetricStatus, string> = {
    normal: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    optimal: 'bg-primary/10 text-primary border-primary/30',
    warning: 'bg-amber-50 text-amber-700 border-amber-200',
    critical: 'bg-red-50 text-red-700 border-red-200',
  }
  return map[status]
}

export function recommendationStatusLabel(
  status: import('../types').RecommendationStatus,
): string {
  const map: Record<import('../types').RecommendationStatus, string> = {
    pending: 'Onay Bekliyor',
    approved: 'Onaylandı',
    applied: 'Uygulandı',
    rejected: 'Reddedildi',
    postponed: 'Ertelendi',
    expired: 'Süresi Doldu',
  }
  return map[status]
}

export function recommendationStatusColors(
  status: import('../types').RecommendationStatus,
): string {
  const map: Record<import('../types').RecommendationStatus, string> = {
    pending: 'bg-amber-50 text-amber-800 border-amber-200',
    approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    applied: 'bg-primary/10 text-primary border-primary/30',
    rejected: 'bg-red-50 text-red-800 border-red-200',
    postponed: 'bg-slate-50 text-slate-700 border-slate-200',
    expired: 'bg-gray-100 text-gray-600 border-gray-200',
  }
  return map[status]
}