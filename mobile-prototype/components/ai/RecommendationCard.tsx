import { useRouter } from 'expo-router'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { Card } from '@/components/ui/Card'
import { PriorityBadge, RecommendationStatusBadge } from '@/components/ui/StatusBadge'
import { colors } from '@/constants/theme'
import type { AIRecommendation } from '@/types'

export function RecommendationCard({ item, compact }: { item: AIRecommendation; compact?: boolean }) {
  const router = useRouter()

  return (
    <Pressable onPress={() => router.push(`/ai/${item.id}` as never)}>
      <Card style={styles.card}>
        <View style={styles.top}>
          <PriorityBadge priority={item.priority} />
          <RecommendationStatusBadge status={item.status} />
        </View>
        <Text style={styles.title}>{item.title}</Text>
        {!compact ? (
          <Text style={styles.body} numberOfLines={2}>
            {item.explanation}
          </Text>
        ) : null}
        <View style={styles.meta}>
          <Text style={styles.metaText}>
            Tahmini tasarruf:{' '}
            {item.estimatedSavingsTL == null ? 'Hesaplanamadı' : `${item.estimatedSavingsTL.toLocaleString('tr-TR')} TL`}
          </Text>
          <Text style={styles.metaText}>{item.confidence == null ? 'Güven yok' : `%${item.confidence} güven`}</Text>
        </View>
      </Card>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 10,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    flexWrap: 'wrap',
    gap: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
    lineHeight: 20,
  },
  body: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 18,
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    flexWrap: 'wrap',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
})