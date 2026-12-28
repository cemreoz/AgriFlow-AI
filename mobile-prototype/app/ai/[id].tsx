import { useLocalSearchParams } from 'expo-router'
import { Clock, ThumbsDown, ThumbsUp, Timer } from 'lucide-react-native'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { ApiError } from '@/api/client'
import { getRecommendation } from '@/api/endpoints'
import { mapRecommendation } from '@/api/mappers'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/AsyncState'
import { Card } from '@/components/ui/Card'
import { PriorityBadge, RecommendationStatusBadge } from '@/components/ui/StatusBadge'
import { useApp } from '@/context/AppContext'
import { colors, radius } from '@/constants/theme'
import type { AIRecommendation, RecommendationStatus } from '@/types'

export default function RecommendationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { recommendations, selectedGreenhouse, updateRecommendationStatus, refreshRecommendations } = useApp()
  const cached = recommendations.find((r) => r.id === id)
  const [item, setItem] = useState<AIRecommendation | null>(cached ?? null)
  const [loading, setLoading] = useState(!cached)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const greenhouseId = cached?.greenhouseId ?? selectedGreenhouse?.id
    if (!id || !greenhouseId) return
    let cancelled = false
    getRecommendation(greenhouseId, id)
      .then((data) => {
        if (cancelled) return
        setItem(mapRecommendation(data))
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Öneri yüklenemedi.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id, cached?.greenhouseId, selectedGreenhouse?.id])

  const changeStatus = async (status: RecommendationStatus) => {
    if (!item) return
    setSaving(true)
    setError(null)
    try {
      await updateRecommendationStatus(item.id, status)
      await refreshRecommendations()
      const updated = await getRecommendation(item.greenhouseId, item.id)
      setItem(mapRecommendation(updated))
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError(err.message || 'Bu durum geçişi geçersiz.')
      } else {
        setError(err instanceof Error ? err.message : 'Durum güncellenemedi.')
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <Screen>
        <LoadingState message="Öneri yükleniyor..." />
      </Screen>
    )
  }

  if (!item) {
    return (
      <Screen>
        <EmptyState message={error ?? 'Öneri bulunamadı.'} />
      </Screen>
    )
  }

  const actionable = item.status === 'pending' || item.status === 'postponed'

  return (
    <Screen>
      {error ? <ErrorState message={error} /> : null}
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
        {item.sensorInputs.length === 0 ? <Text style={styles.cardBody}>Sensör girdisi yok.</Text> : null}
        {item.sensorInputs.map((s) => (
          <Text key={s} style={styles.bullet}>
            • {s}
          </Text>
        ))}
      </Card>

      <Card style={styles.metrics}>
        <Metric
          label="Tahmini enerji tasarrufu"
          value={
            item.estimatedSavingsTL == null
              ? 'Hesaplanamadı'
              : `${item.estimatedSavingsTL.toLocaleString('tr-TR')} ${item.currency === 'TRY' ? 'TL' : item.currency}`
          }
        />
        <Metric
          label="Verim etkisi"
          value={item.yieldImpactPercent == null ? 'Hesaplanamadı' : item.yieldImpactPercent === 0 ? 'Nötr' : `%${item.yieldImpactPercent}`}
        />
        <Metric label="Güven seviyesi" value={item.confidence == null ? 'Belirtilmedi' : `%${item.confidence}`} />
        <Metric label="Geçerlilik" value={item.validUntil} icon />
      </Card>

      {actionable ? (
        <View style={styles.actions}>
          <Pressable style={[styles.btn, styles.approve]} onPress={() => void changeStatus('approved')} disabled={saving}>
            <ThumbsUp size={18} color="#fff" />
            <Text style={styles.btnText}>Onayla</Text>
          </Pressable>
          <Pressable style={[styles.btn, styles.postpone]} onPress={() => void changeStatus('postponed')} disabled={saving}>
            <Timer size={18} color={colors.textMain} />
            <Text style={[styles.btnText, styles.postponeText]}>Ertele</Text>
          </Pressable>
          <Pressable style={[styles.btn, styles.reject]} onPress={() => void changeStatus('rejected')} disabled={saving}>
            <ThumbsDown size={18} color={colors.critical} />
            <Text style={[styles.btnText, styles.rejectText]}>Reddet</Text>
          </Pressable>
        </View>
      ) : item.status === 'approved' ? (
        <Pressable style={[styles.btn, styles.approve]} onPress={() => void changeStatus('applied')} disabled={saving}>
          <Text style={styles.btnText}>Uygulandı olarak işaretle</Text>
        </Pressable>
      ) : (
        <Card>
          <Text style={styles.cardBody}>Bu öneri için işlem kapalı.</Text>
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
