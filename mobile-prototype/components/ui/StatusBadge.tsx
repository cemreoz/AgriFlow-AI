import { StyleSheet, Text, View } from 'react-native'

import { colors, radius } from '@/constants/theme'
import type { MetricStatus, RecommendationPriority, RecommendationStatus } from '@/types'

const metricLabels: Record<MetricStatus, string> = {
  optimal: 'Optimal',
  normal: 'Normal',
  warning: 'Uyarı',
  critical: 'Kritik',
}

const metricColors: Record<MetricStatus, string> = {
  optimal: colors.primary,
  normal: colors.textSecondary,
  warning: colors.warning,
  critical: colors.critical,
}

const recStatusLabels: Record<RecommendationStatus, string> = {
  pending: 'Bekliyor',
  approved: 'Onaylandı',
  applied: 'Uygulandı',
  rejected: 'Reddedildi',
  postponed: 'Ertelendi',
  expired: 'Süresi doldu',
}

export function MetricBadge({ status }: { status: MetricStatus }) {
  return (
    <View style={[styles.badge, { backgroundColor: `${metricColors[status]}18` }]}>
      <Text style={[styles.text, { color: metricColors[status] }]}>{metricLabels[status]}</Text>
    </View>
  )
}

export function PriorityBadge({ priority }: { priority: RecommendationPriority }) {
  const color =
    priority === 'yüksek' ? colors.critical : priority === 'orta' ? colors.warning : colors.textSecondary
  return (
    <View style={[styles.badge, { backgroundColor: `${color}18` }]}>
      <Text style={[styles.text, { color }]}>{priority} öncelik</Text>
    </View>
  )
}

export function RecommendationStatusBadge({ status }: { status: RecommendationStatus }) {
  const color =
    status === 'approved'
      ? colors.primary
      : status === 'applied'
        ? colors.success
        : status === 'rejected'
          ? colors.critical
          : status === 'postponed'
            ? colors.warning
            : colors.textSecondary
  return (
    <View style={[styles.badge, { backgroundColor: `${color}18` }]}>
      <Text style={[styles.text, { color }]}>{recStatusLabels[status]}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
})