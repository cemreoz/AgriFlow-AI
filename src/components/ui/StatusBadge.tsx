import { cn, statusColors, statusLabel } from '../../lib/utils'
import type { MetricStatus } from '../../types'

export function StatusBadge({ status }: { status: MetricStatus }) {
  return (
    <span className={cn('inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium', statusColors(status))}>
      {statusLabel(status)}
    </span>
  )
}