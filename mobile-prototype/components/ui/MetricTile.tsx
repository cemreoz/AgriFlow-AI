import { LucideIcon } from 'lucide-react-native'
import { StyleSheet, Text, View } from 'react-native'

import { Card } from '@/components/ui/Card'
import { MetricBadge } from '@/components/ui/StatusBadge'
import { colors } from '@/constants/theme'
import type { MetricStatus } from '@/types'

export function MetricTile({
  label,
  value,
  unit,
  status,
  trend,
  icon: Icon,
}: {
  label: string
  value: number | string
  unit: string
  status: MetricStatus
  trend?: number
  icon: LucideIcon
}) {
  const trendLabel =
    trend === undefined ? null : `${trend > 0 ? '+' : ''}${trend}${unit === '%' || unit === '°C' ? unit : ''}`

  return (
    <Card style={styles.tile}>
      <View style={styles.top}>
        <Icon size={18} color={colors.primary} />
        <MetricBadge status={status} />
      </View>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>
        {value}
        <Text style={styles.unit}> {unit}</Text>
      </Text>
      {trendLabel ? (
        <Text style={[styles.trend, trend && trend < 0 ? styles.trendDown : styles.trendUp]}>{trendLabel}</Text>
      ) : null}
    </Card>
  )
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: '46%',
    maxWidth: '48%',
    marginBottom: 10,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  value: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textMain,
    marginTop: 4,
  },
  unit: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  trend: {
    fontSize: 11,
    marginTop: 4,
  },
  trendUp: {
    color: colors.success,
  },
  trendDown: {
    color: colors.primary,
  },
})