import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { SimpleBarChart } from '@/components/ui/SimpleBarChart'
import { historyClimate, historyEnergy, historyWater } from '@/data/mockData'
import { colors, radius } from '@/constants/theme'

type Range = '7' | '14' | '30'
type Metric = 'climate' | 'energy' | 'water'

export default function HistoryScreen() {
  const [range, setRange] = useState<Range>('14')
  const [metric, setMetric] = useState<Metric>('energy')

  const slice = range === '7' ? 7 : range === '14' ? 14 : 14

  const chart =
    metric === 'climate'
      ? historyClimate.slice(0, slice).map((d) => ({ label: d.label, value: d.sıcaklık }))
      : metric === 'energy'
        ? historyEnergy.slice(0, slice).map((d) => ({ label: d.label, value: d.kWh }))
        : historyWater.slice(0, slice).map((d) => ({ label: d.label, value: d.m3 }))

  return (
    <Screen>
      <Text style={styles.label}>Tarih aralığı</Text>
      <View style={styles.filters}>
        {(['7', '14', '30'] as Range[]).map((r) => (
          <Pressable
            key={r}
            onPress={() => setRange(r)}
            style={[styles.chip, range === r && styles.chipActive]}
          >
            <Text style={[styles.chipText, range === r && styles.chipTextActive]}>{r} gün</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Grafik türü</Text>
      <View style={styles.filters}>
        {(
          [
            ['energy', 'Enerji'],
            ['water', 'Su'],
            ['climate', 'İklim'],
          ] as const
        ).map(([id, label]) => (
          <Pressable
            key={id}
            onPress={() => setMetric(id)}
            style={[styles.chip, metric === id && styles.chipActive]}
          >
            <Text style={[styles.chipText, metric === id && styles.chipTextActive]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <Card style={{ marginTop: 12 }}>
        <Text style={styles.cardTitle}>Performans grafiği</Text>
        <SimpleBarChart data={chart} />
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Text style={styles.cardTitle}>Karşılaştırma özeti</Text>
        <Text style={styles.body}>
          Seçilen aralıkta AI destekli plan, klasik plana kıyasla %8 daha düşük enerji maliyeti gösteriyor.
        </Text>
      </Card>
    </Screen>
  )
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 8,
    marginTop: 4,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}14`,
  },
  chipText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.primary,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 8,
  },
  body: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },
})