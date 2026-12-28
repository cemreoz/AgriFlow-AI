import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { getDailySavings, getSavingsSummary } from '@/api/endpoints'
import { toNumber } from '@/api/mappers'
import type { DailySavingsResponse, SavingsSummary } from '@/api/types'
import { GreenhousePicker } from '@/components/layout/GreenhousePicker'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, ErrorState, LoadingState, UnavailableState } from '@/components/ui/AsyncState'
import { Card } from '@/components/ui/Card'
import { SimpleBarChart } from '@/components/ui/SimpleBarChart'
import { useApp } from '@/context/AppContext'
import { colors } from '@/constants/theme'

export default function WaterScreen() {
  const { selectedGreenhouse, recommendations } = useApp()
  const irrigationTips = recommendations.filter((r) => r.category === 'irrigation')
  const [summary, setSummary] = useState<SavingsSummary | null>(null)
  const [daily, setDaily] = useState<DailySavingsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!selectedGreenhouse) return
    let cancelled = false
    Promise.all([getSavingsSummary(selectedGreenhouse.id), getDailySavings(selectedGreenhouse.id)])
      .then(([nextSummary, nextDaily]) => {
        if (cancelled) return
        setSummary(nextSummary)
        setDaily(nextDaily)
        setError(null)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Su verileri yüklenemedi.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedGreenhouse])

  if (!selectedGreenhouse) {
    return (
      <Screen>
        <EmptyState message="Su verisi için sera seçin." />
      </Screen>
    )
  }

  const chartData =
    daily?.days.map((row) => ({
      label: row.date.slice(5),
      value: toNumber(row.water_consumption_m3) ?? 0,
    })) ?? []

  return (
    <Screen>
      <GreenhousePicker />
      {loading ? <LoadingState message="Su verileri yükleniyor..." /> : null}
      {error ? <ErrorState message={error} /> : null}

      <View style={styles.grid}>
        <Summary label="Su tüketimi" value={`${toNumber(summary?.water_consumption_m3) ?? '—'} m³`} />
        <Summary
          label="Su maliyeti"
          value={summary?.water_cost == null ? 'Hesaplanamadı' : `${toNumber(summary.water_cost) ?? '—'} TL`}
        />
        <Summary
          label="Tahmini tasarruf"
          value={
            summary?.estimated_savings == null ? 'Hesaplanamadı' : `${toNumber(summary.estimated_savings) ?? '—'} TL`
          }
        />
        <Summary label="Gerçekleşmiş tasarruf" value="Hesaplanamadı" />
      </View>

      <UnavailableState message="Sonraki sulama saati backend'de henüz yok." />

      <Card style={{ marginBottom: 12 }}>
        <Text style={styles.title}>Günlük su tüketimi</Text>
        {chartData.length === 0 ? (
          <EmptyState message="Su ölçümü yok." />
        ) : (
          <SimpleBarChart data={chartData} color={colors.primaryLight} />
        )}
      </Card>

      <Text style={styles.section}>Bloklar</Text>
      {selectedGreenhouse.blocks.length === 0 ? <EmptyState message="Blok kaydı yok." /> : null}
      {selectedGreenhouse.blocks.map((b) => (
        <Card key={b.id} style={styles.block}>
          <Text style={styles.blockName}>{b.name}</Text>
          <Text style={styles.blockMeta}>
            Nem: {b.moisture == null ? 'Kayıt yok' : `%${b.moisture}`} · Son: {b.lastIrrigation}
          </Text>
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
    marginTop: 10,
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
    fontSize: 16,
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
