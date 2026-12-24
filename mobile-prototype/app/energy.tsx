import { StyleSheet, Text, View } from 'react-native'

import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { SimpleBarChart } from '@/components/ui/SimpleBarChart'
import { energyChartData, energySummary } from '@/data/mockData'
import { colors } from '@/constants/theme'

export default function EnergyScreen() {
  const chartData = energyChartData.map((d) => ({ label: d.label, value: d.kWh }))

  return (
    <Screen>
      <View style={styles.grid}>
        <SummaryTile label="Günlük tüketim" value={`${energySummary.dailyKwh} kWh`} />
        <SummaryTile label="Günlük maliyet" value={`${energySummary.dailyCostTL} TL`} />
        <SummaryTile label="Tahmini tasarruf" value={`${energySummary.estimatedSavingsTL} TL`} highlight />
        <SummaryTile label="TL/kg" value={`${energySummary.costPerKg}`} />
      </View>

      <Card style={styles.chartCard}>
        <Text style={styles.cardTitle}>Tüketim grafiği (24 saat)</Text>
        <SimpleBarChart data={chartData} />
      </Card>

      <Card>
        <Text style={styles.cardTitle}>Tarife karşılaştırması</Text>
        <CompareRow label="Planlı tüketim" kwh={energySummary.planKwh} cost={energySummary.planCost} />
        <CompareRow label="AI destekli" kwh={energySummary.aiKwh} cost={energySummary.aiCost} accent />
      </Card>
    </Screen>
  )
}

function SummaryTile({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <Card style={[styles.tile, highlight && styles.tileHi]}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
    </Card>
  )
}

function CompareRow({
  label,
  kwh,
  cost,
  accent,
}: {
  label: string
  kwh: number
  cost: number
  accent?: boolean
}) {
  return (
    <View style={styles.compareRow}>
      <Text style={[styles.compareLabel, accent && { color: colors.primary }]}>{label}</Text>
      <Text style={styles.compareVal}>
        {kwh} kWh · {cost} TL
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  tile: {
    width: '48%',
    marginBottom: 0,
  },
  tileHi: {
    borderColor: colors.primary,
  },
  tileLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  tileValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textMain,
    marginTop: 6,
  },
  chartCard: {
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 8,
  },
  compareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 8,
    flexWrap: 'wrap',
  },
  compareLabel: {
    fontSize: 13,
    color: colors.textMain,
    fontWeight: '600',
  },
  compareVal: {
    fontSize: 13,
    color: colors.textSecondary,
  },
})