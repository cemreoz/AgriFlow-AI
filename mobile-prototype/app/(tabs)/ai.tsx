import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { generateRecommendations } from '@/api/endpoints'
import { RecommendationCard } from '@/components/ai/RecommendationCard'
import { AppHeader } from '@/components/layout/AppHeader'
import { GreenhousePicker } from '@/components/layout/GreenhousePicker'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/AsyncState'
import { useApp } from '@/context/AppContext'
import { colors, radius, spacing } from '@/constants/theme'

export default function AICenterScreen() {
  const {
    selectedGreenhouse,
    recommendations,
    recommendationsLoading,
    recommendationsError,
    refreshRecommendations,
  } = useApp()
  const pending = recommendations.filter((r) => r.status === 'pending')
  const [generating, setGenerating] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const onGenerate = async () => {
    if (!selectedGreenhouse) return
    setGenerating(true)
    setError(null)
    setMessage(null)
    try {
      const result = await generateRecommendations(selectedGreenhouse.id)
      await refreshRecommendations()
      setMessage(`${result.created_count} yeni öneri üretildi, ${result.existing_count} mevcut öneri korundu.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Öneriler üretilemedi.')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <Screen>
      <AppHeader title="AI Karar Merkezi" subtitle={`${pending.length} bekleyen öneri`} />
      <GreenhousePicker />

      <Text style={styles.hint}>
        Bu aşamada yalnızca kural tabanlı öneriler kullanılır. Gerçek LLM sohbeti henüz yok. Tasarruf değerleri teorik tahmindir.
      </Text>

      {selectedGreenhouse ? (
        <Pressable style={styles.btn} onPress={onGenerate} disabled={generating}>
          <Text style={styles.btnText}>{generating ? 'Üretiliyor...' : 'Öneri üret'}</Text>
        </Pressable>
      ) : (
        <EmptyState message="Öneri görmek için önce bir sera seçin." />
      )}

      {message ? <Text style={styles.ok}>{message}</Text> : null}
      {error ? <ErrorState message={error} /> : null}
      {recommendationsLoading ? <LoadingState message="Öneriler yükleniyor..." /> : null}
      {recommendationsError ? (
        <ErrorState message={recommendationsError} onRetry={() => void refreshRecommendations()} />
      ) : null}
      {!recommendationsLoading && selectedGreenhouse && recommendations.length === 0 ? (
        <EmptyState message="Bu sera için henüz öneri yok. Öneri üret ile kural tabanlı öneri oluşturabilirsiniz." />
      ) : null}

      {recommendations.map((r) => (
        <RecommendationCard key={r.id} item={r} />
      ))}
      <View style={{ height: spacing.sm }} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  hint: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
    marginBottom: 12,
    marginTop: 10,
  },
  btn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
  },
  ok: {
    fontSize: 13,
    color: colors.primary,
    marginBottom: 10,
  },
})
