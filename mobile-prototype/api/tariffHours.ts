import type { TariffPublic } from './types'
import { toNumber } from './mappers'

export type TariffBand = 'gündüz' | 'pik' | 'gece'

export function getTariffType(
  hour: number,
  tariff: Pick<TariffPublic, 'day_start' | 'day_end' | 'peak_start' | 'peak_end'>,
): TariffBand {
  if (hour >= tariff.peak_start && hour < tariff.peak_end) return 'pik'
  if (tariff.day_start < tariff.day_end) {
    if (hour >= tariff.day_start && hour < tariff.day_end) return 'gündüz'
    return 'gece'
  }
  if (hour >= tariff.day_start || hour < tariff.day_end) return 'gündüz'
  return 'gece'
}

export function tariffPriceForHour(hour: number, tariff: TariffPublic): number | null {
  const band = getTariffType(hour, tariff)
  if (band === 'gündüz') return toNumber(tariff.day_price)
  if (band === 'pik') return toNumber(tariff.peak_price)
  return toNumber(tariff.night_price)
}

export function buildTariffSchedule(tariff: TariffPublic) {
  return Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${hour.toString().padStart(2, '0')}:00`,
    tariff: getTariffType(hour, tariff),
    price: tariffPriceForHour(hour, tariff),
  }))
}
