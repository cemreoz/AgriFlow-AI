import { useLocalSearchParams } from 'expo-router'
import { StyleSheet, Text, View } from 'react-native'

import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { MetricBadge } from '@/components/ui/StatusBadge'
import { greenhouses } from '@/data/mockData'
import { colors } from '@/constants/theme'

export default function GreenhouseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const gh = greenhouses.find((g) => g.id === id) ?? greenhouses[0]

  return (
    <Screen>
      <Card>
        <Text style={styles.title}>{gh.name}</Text>
        <Text style={styles.sub}>{gh.location}</Text>
        <View style={styles.row}>
          <Text style={styles.meta}>Alan: {gh.areaM2.toLocaleString('tr-TR')} m²</Text>
          <MetricBadge status={gh.health} />
        </View>
        <Text style={styles.meta}>Ürün: {gh.crop}</Text>
        <Text style={styles.meta}>Büyüme dönemi: {gh.growthStage}</Text>
        <Text style={styles.meta}>
          Anlık: {gh.temperature}°C · %{gh.humidity} nem
        </Text>
      </Card>

      <Text style={styles.section}>Bloklar</Text>
      {gh.blocks.map((b) => (
        <Card key={b.id} style={styles.block}>
          <View style={styles.blockHead}>
            <Text style={styles.blockName}>{b.name}</Text>
            <MetricBadge status={b.status} />
          </View>
          <Text style={styles.blockMeta}>{b.areaM2.toLocaleString('tr-TR')} m²</Text>
          <Text style={styles.blockMeta}>Toprak nemi: %{b.moisture}</Text>
          <Text style={styles.blockMeta}>Son sulama: {b.lastIrrigation}</Text>
        </Card>
      ))}
    </Screen>
  )
}

const styles = StyleSheet.create({
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textMain,
  },
  sub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  meta: {
    fontSize: 13,
    color: colors.textMain,
    marginTop: 6,
  },
  section: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
    marginVertical: 12,
  },
  block: {
    marginBottom: 10,
  },
  blockHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  blockName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
    flex: 1,
  },
  blockMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
})