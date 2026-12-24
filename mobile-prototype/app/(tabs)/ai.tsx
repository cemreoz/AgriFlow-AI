import { StyleSheet, Text, View } from 'react-native'

import { RecommendationCard } from '@/components/ai/RecommendationCard'
import { AppHeader } from '@/components/layout/AppHeader'
import { Screen } from '@/components/layout/Screen'
import { useApp } from '@/context/AppContext'
import { colors, spacing } from '@/constants/theme'

export default function AICenterScreen() {
  const { recommendations } = useApp()
  const pending = recommendations.filter((r) => r.status === 'pending')

  return (
    <Screen>
      <AppHeader title="AI Karar Merkezi" subtitle={`${pending.length} bekleyen öneri`} />

      <Text style={styles.hint}>
        Onayladığınız öneriler «Onaylandı» olarak kalır; saha uygulaması ayrı «Uygulandı» durumunda gösterilir.
      </Text>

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
  },
})