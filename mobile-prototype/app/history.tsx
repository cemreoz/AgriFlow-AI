import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { getDailySavings, listMeasurements } from '@/api/endpoints'
import { toNumber } from '@/api/mappers'
import type { DailySavingsResponse, MeasurementPublic } from '@/api/types'
import { GreenhousePicker } from '@/components/layout/GreenhousePicker'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/AsyncState'
import { Card } from '@/components/ui/Card'
import { SimpleBarChart } from '@/components/ui/SimpleBarChart'
import { useApp } from '@/context/AppContext'
import { colors, radius } from '@/constants/theme'

type Range = '7' | '14' | '30'
type Metric = 'climate' | 'energy' | 'water'

function rangeStart(days: number): string {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return date.toISOString()
}

export default function HistoryScreen() {
  const { selectedGreenhouse } = useApp()
  const [range, setRange] = useState<Range>('14')
  const [metric, setMetric] = useState<Metric>('energy')
  const [daily, setDaily] = useState<DailySavingsResponse | null>(null)
  const [measurements, setMeasurements] = useState<MeasurementPublic[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!selectedGreenhouse) return
    const days = Number(range)
    let cancelled = false
    Promise.all([
      getDailySavings(selectedGreenhouse.id, { start_date: rangeStart(days) }),
      listMeasurements(selectedGreenhouse.id, {
        sensor_type: metric === 'climate' ? 'temperature' : undefined,
        start_date: rangeStart(days),
        limit: 500,
      }),
    ])
      .then(([nextDaily, nextMeasurements]) => {
        if (cancelled) return
        setDaily(nextDaily)
        setMeasurements(nextMeasurements)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Geçmiş veriler yüklenemedi.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedGreenhouse, range, metric])

  const chart =
    metric === 'energy'
      ? (daily?.days ?? []).map((row) => ({ label: row.date.slice(5), value: toNumber(row.energy_consumption_kwh) ?? 0 }))
      : metric === 'water'
        ? (daily?.days ?? []).map((row) => ({ label: row.date.slice(5), value: toNumber(row.water_consumption_m3) ?? 0 }))
        : measurements
            .filter((item) => item.sensor_type === 'temperature')
            .slice(0, 14)
            .map((item) => ({
              label: new Date(item.recorded_at).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' }),
              value: toNumber(item.value) ?? 0,
            }))

  return (
    <Screen>
      <GreenhousePicker />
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

      {loading ? <LoadingState message="Geçmiş veriler yükleniyor..." /> : null}
      {error ? <ErrorState message={error} /> : null}

      <Card style={{ marginTop: 12 }}>
        <Text style={styles.cardTitle}>Performans grafiği</Text>
        {chart.length === 0 ? <EmptyState message="Seçilen aralıkta veri yok." /> : <SimpleBarChart data={chart} />}
      </Card>

      <Card style={{ marginTop: 12 }}>
        <Text style={styles.cardTitle}>Karşılaştırma özeti</Text>
        <Text style={styles.body}>
          Klasik plan ile AI destekli plan karşılaştırması backend tarafında henüz yok. Grafikler kayıtlı ölçüm ve tasarruf
          hesaplarından gelir.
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
    marginTop: 8,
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
