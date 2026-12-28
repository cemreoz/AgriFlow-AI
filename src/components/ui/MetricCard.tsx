import {
  Cloud,
  Coins,
  Droplets,
  Gauge,
  Leaf,
  Thermometer,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn, formatNumberTR, statusColors, statusLabel } from '../../lib/utils'
import type { MetricStatus } from '../../types'

const icons: Record<string, LucideIcon> = {
  temperature: Thermometer,
  humidity: Droplets,
  co2: Cloud,
  vpd: Gauge,
  savings: Coins,
  cost: Leaf,
}

export function MetricCard({
  label,
  value,
  unit,
  status,
  trend,
  iconKey,
  showTrend = true,
}: {
  label: string
  value: number | string
  unit: string
  status: MetricStatus
  trend: number
  iconKey: keyof typeof icons
  showTrend?: boolean
}) {
  const Icon = icons[iconKey] ?? Gauge
  const up = trend >= 0

  return (
    <div className="rounded-xl bg-card p-5 shadow-card border border-black/[0.04]">
      <div className="flex items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon size={20} />
        </div>
        <span className={cn('rounded-full border px-2 py-0.5 text-xs font-medium', statusColors(status))}>
          {statusLabel(status)}
        </span>
      </div>
      <p className="mt-4 text-sm text-text-secondary">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-text-main">
        {typeof value === 'number' ? formatNumberTR(value, value % 1 ? 1 : 0) : value}
        <span className="ml-1 text-base font-medium text-text-secondary">{unit}</span>
      </p>
      {showTrend && (
        <div className={cn('mt-2 flex items-center gap-1 text-xs font-medium', up ? 'text-emerald-600' : 'text-amber-600')}>
          {up ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          <span>{up ? '+' : ''}{formatNumberTR(trend, 1)}% önceki güne göre</span>
        </div>
      )}
    </div>
  )
}