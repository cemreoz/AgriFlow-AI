import { StyleSheet, Text, View } from 'react-native'

import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { SimpleBarChart } from '@/components/ui/SimpleBarChart'
import { useApp } from '@/context/AppContext'
import { waterChartData, waterSummary } from '@/data/mockData'
import { colors } from '@/constants/theme'

export default function WaterScreen() {
  const { selectedGreenhouse, recommendations } = useApp()
  const irrigationTips = recommendations.filter((r) => r.title.toLowerCase().includes('sulama'))

  return (
    <Screen>
      <View style={styles.grid}>
        <Summary label="Günlük" value={`${waterSummary.dailyM3} m³`} />
        <Summary label="Haftalık" value={`${waterSummary.weeklyM3} m³`} />
        <Summary label="Tasarruf" value={`${waterSummary.savingsM3} m³ (%${waterSummary.savingsPercent})`} />
        <Summary label="Sonraki sulama" value={waterSummary.nextIrrigation} />
      </View>

      <Card style={{ marginBottom: 12 }}>
        <Text style={styles.title}>Haftalık tüketim</Text>
        <SimpleBarChart
          data={waterChartData.map((d) => ({ label: d.label, value: d.value }))}
          color={colors.primaryLight}
        />
      </Card>

      <Text style={styles.section}>Blok bazlı tüketim</Text>
      {selectedGreenhouse.blocks.map((b) => (
        <Card key={b.id} style={styles.block}>
          <Text style={styles.blockName}>{b.name}</Text>
          <Text style={styles.blockMeta}>Nem: %{b.moisture} · Son: {b.lastIrrigation}</Text>
        </Card>
      ))}

      <Text style={styles.section}>AI sulama önerileri</Text>
      {irrigationTips.length ? (
        irrigationTips.map((r) => (
          <Card key={r.id} style={styles.block}>
            <Text style={styles.blockName}>{r.title}</Text>
            <Text style={styles.blockMeta}>{r.explanation}</Text>
          </Card>
        ))
      ) : (
        <Card>
          <Text style={styles.blockMeta}>Aktif sulama önerisi yok.</Text>
        </Card>
      )}
    </Screen>
  )
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <Card style={styles.summary}>
      <Text style={styles.sumLabel}>{label}</Text>
      <Text style={styles.sumVal}>{value}</Text>
    </Card>
  )
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  summary: {
    width: '48%',
    marginBottom: 8,
  },
  sumLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  sumVal: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textMain,
    marginTop: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 8,
  },
  section: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
    marginVertical: 10,
  },
  block: {
    marginBottom: 8,
  },
  blockName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMain,
  },
  blockMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 17,
  },
})