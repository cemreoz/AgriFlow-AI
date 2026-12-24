import { useRouter } from 'expo-router'
import { MapPin, Sprout } from 'lucide-react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { AppHeader } from '@/components/layout/AppHeader'
import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { MetricBadge } from '@/components/ui/StatusBadge'
import { greenhouses } from '@/data/mockData'
import { colors, spacing } from '@/constants/theme'

export default function GreenhousesScreen() {
  const router = useRouter()

  return (
    <Screen>
      <AppHeader title="Seralarım" subtitle="Aktif üretim alanları" />

      {greenhouses.map((g) => (
        <Pressable key={g.id} onPress={() => router.push(`/greenhouse/${g.id}` as never)}>
          <Card style={styles.card}>
            <View style={styles.head}>
              <Text style={styles.name}>{g.name}</Text>
              <MetricBadge status={g.health} />
            </View>
            <View style={styles.row}>
              <MapPin size={14} color={colors.textSecondary} />
              <Text style={styles.meta}>{g.location}</Text>
            </View>
            <View style={styles.row}>
              <Sprout size={14} color={colors.textSecondary} />
              <Text style={styles.meta}>
                {g.crop} · {g.growthStage}
              </Text>
            </View>
            <View style={styles.stats}>
              <Text style={styles.stat}>{g.areaM2.toLocaleString('tr-TR')} m²</Text>
              <Text style={styles.stat}>
                {g.temperature}°C · %{g.humidity} nem
              </Text>
              <Text style={styles.stat}>{g.blocks.length} blok</Text>
            </View>
          </Card>
        </Pressable>
      ))}
      <View style={{ height: spacing.sm }} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  meta: {
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  stat: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMain,
  },
})