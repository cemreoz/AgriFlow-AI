import { useLocalSearchParams } from 'expo-router'
import { Clock, ThumbsDown, ThumbsUp, Timer } from 'lucide-react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { PriorityBadge, RecommendationStatusBadge } from '@/components/ui/StatusBadge'
import { useApp } from '@/context/AppContext'
import { colors, radius } from '@/constants/theme'

export default function RecommendationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { recommendations, updateRecommendationStatus } = useApp()
  const item = recommendations.find((r) => r.id === id)

  if (!item) {
    return (
      <Screen>
        <Text>Öneri bulunamadı.</Text>
      </Screen>
    )
  }

  const actionable = item.status === 'pending' || item.status === 'postponed'

  return (
    <Screen>
      <View style={styles.badges}>
        <PriorityBadge priority={item.priority} />
        <RecommendationStatusBadge status={item.status} />
      </View>

      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.body}>{item.explanation}</Text>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Önerinin nedeni</Text>
        <Text style={styles.cardBody}>{item.reason}</Text>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>İlgili sensör verileri</Text>
        {item.sensorInputs.map((s) => (
          <Text key={s} style={styles.bullet}>
            • {s}
          </Text>
        ))}
      </Card>

      <Card style={styles.metrics}>
        <Metric label="Tahmini enerji tasarrufu" value={`${item.estimatedSavingsTL.toLocaleString('tr-TR')} TL`} />
        <Metric
          label="Verim etkisi"
          value={item.yieldImpactPercent === 0 ? 'Nötr' : `%${item.yieldImpactPercent}`}
        />
        <Metric label="Güven seviyesi" value={`%${item.confidence}`} />
        <Metric label="Geçerlilik" value={item.validUntil} icon />
      </Card>

      {actionable ? (
        <View style={styles.actions}>
          <Pressable
            style={[styles.btn, styles.approve]}
            onPress={() => updateRecommendationStatus(item.id, 'approved')}
          >
            <ThumbsUp size={18} color="#fff" />
            <Text style={styles.btnText}>Onayla</Text>
          </Pressable>
          <Pressable
            style={[styles.btn, styles.postpone]}
            onPress={() => updateRecommendationStatus(item.id, 'postponed')}
          >
            <Timer size={18} color={colors.textMain} />
            <Text style={[styles.btnText, styles.postponeText]}>Ertele</Text>
          </Pressable>
          <Pressable
            style={[styles.btn, styles.reject]}
            onPress={() => updateRecommendationStatus(item.id, 'rejected')}
          >
            <ThumbsDown size={18} color={colors.critical} />
            <Text style={[styles.btnText, styles.rejectText]}>Reddet</Text>
          </Pressable>
        </View>
      ) : (
        <Card>
          <Text style={styles.cardBody}>
            {item.status === 'approved'
              ? 'Bu öneri onaylandı. Saha ekibi uyguladığında durum «Uygulandı» olarak güncellenir.'
              : 'Bu öneri için işlem kapalı.'}
          </Text>
        </Card>
      )}
    </Screen>
  )
}

function Metric({ label, value, icon }: { label: string; value: string; icon?: boolean }) {
  return (
    <View style={styles.metricRow}>
      {icon ? <Clock size={16} color={colors.textSecondary} /> : null}
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badges: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textMain,
    lineHeight: 26,
  },
  body: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 12,
  },
  card: {
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 6,
  },
  cardBody: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  bullet: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  metrics: {
    gap: 8,
    marginBottom: 12,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  metricLabel: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMain,
  },
  actions: {
    gap: 10,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: radius.md,
  },
  approve: {
    backgroundColor: colors.primary,
  },
  postpone: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reject: {
    backgroundColor: `${colors.critical}12`,
    borderWidth: 1,
    borderColor: `${colors.critical}40`,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#fff',
  },
  postponeText: {
    color: colors.textMain,
  },
  rejectText: {
    color: colors.critical,
  },
})