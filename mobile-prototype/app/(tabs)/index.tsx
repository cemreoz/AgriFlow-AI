import { useEffect, useState } from 'react'
import {
  Activity,
  Brain,
  Droplets,
  Gauge,
  Thermometer,
  Wind,
  Zap,
} from 'lucide-react-native'
import { StyleSheet, Text, View } from 'react-native'

import { getSavingsSummary } from '@/api/endpoints'
import { latestMeasurement, toNumber } from '@/api/mappers'
import type { SavingsSummary } from '@/api/types'
import { RecommendationCard } from '@/components/ai/RecommendationCard'
import { AppHeader } from '@/components/layout/AppHeader'
import { GreenhousePicker } from '@/components/layout/GreenhousePicker'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/AsyncState'
import { Card } from '@/components/ui/Card'
import { MetricBadge } from '@/components/ui/StatusBadge'
import { MetricTile } from '@/components/ui/MetricTile'
import { MenuRow } from '@/components/ui/MenuRow'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/context/AuthContext'
import { colors, spacing } from '@/constants/theme'

function metricValue(value: number | null, fallback = 'Veri yok') {
  return value == null ? fallback : value
}

export default function HomeScreen() {
  const { user } = useAuth()
  const {
    selectedGreenhouse,
    recommendations,
    measurements,
    greenhousesLoading,
    greenhousesError,
    refreshGreenhouses,
  } = useApp()
  const pending = recommendations.find((r) => r.status === 'pending')
  const [summary, setSummary] = useState<SavingsSummary | null>(null)
  const [summaryError, setSummaryError] = useState<string | null>(null)

  useEffect(() => {
    if (!selectedGreenhouse) return
    let cancelled = false
    getSavingsSummary(selectedGreenhouse.id)
      .then((data) => {
        if (cancelled) return
        setSummary(data)
        setSummaryError(null)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setSummary(null)
        setSummaryError(err instanceof Error ? err.message : 'Özet yüklenemedi.')
      })
    return () => {
      cancelled = true
    }
  }, [selectedGreenhouse])

  const temperature = toNumber(latestMeasurement(measurements, 'temperature')?.value)
  const humidity = toNumber(latestMeasurement(measurements, 'humidity')?.value)
  const co2 = toNumber(latestMeasurement(measurements, 'co2')?.value)
  const vpd = toNumber(latestMeasurement(measurements, 'vpd')?.value)

  return (
    <Screen>
      <AppHeader showBrand subtitle={user ? `Hoş geldiniz, ${user.full_name}` : 'AgriFlow AI'} />
      <GreenhousePicker />

      {greenhousesLoading ? <LoadingState message="Seralar yükleniyor..." /> : null}
      {greenhousesError ? <ErrorState message={greenhousesError} onRetry={() => void refreshGreenhouses()} /> : null}

      {!greenhousesLoading && !selectedGreenhouse ? (
        <EmptyState message="Henüz sera yok. Seralar sekmesinden yeni sera ekleyebilirsiniz." />
      ) : null}

      {selectedGreenhouse ? (
        <>
          <Card style={styles.system}>
            <View style={styles.systemRow}>
              <Activity size={20} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.systemTitle}>Genel sistem durumu</Text>
                <Text style={styles.systemSub}>
                  Harici kontrol üniteleri ve canlı IoT bağlantısı bu aşamada kullanılamıyor. Gösterilen değerler kayıtlı ölçümlerdir.
                </Text>
              </View>
              <MetricBadge status={selectedGreenhouse.health} />
            </View>
          </Card>

          <Text style={styles.section}>İklim özeti</Text>
          <View style={styles.grid}>
            <MetricTile
              label="Sıcaklık"
              value={metricValue(temperature)}
              unit={temperature == null ? '' : '°C'}
              status={selectedGreenhouse.health}
              icon={Thermometer}
            />
            <MetricTile
              label="Bağıl nem"
              value={metricValue(humidity)}
              unit={humidity == null ? '' : '%'}
              status={selectedGreenhouse.health}
              icon={Droplets}
            />
            <MetricTile
              label="CO₂"
              value={metricValue(co2)}
              unit={co2 == null ? '' : 'ppm'}
              status={selectedGreenhouse.health}
              icon={Wind}
            />
            <MetricTile
              label="VPD"
              value={metricValue(vpd)}
              unit={vpd == null ? '' : 'kPa'}
              status={selectedGreenhouse.health}
              icon={Gauge}
            />
          </View>

          <Text style={styles.section}>Enerji ve su</Text>
          {summaryError ? <ErrorState message={summaryError} /> : null}
          <View style={styles.grid}>
            <MetricTile
              label="Enerji tüketimi"
              value={summary ? (toNumber(summary.energy_consumption_kwh) ?? 'Veri yok') : 'Veri yok'}
              unit={summary ? 'kWh' : ''}
              status="normal"
              icon={Zap}
            />
            <MetricTile
              label="Enerji maliyeti"
              value={
                summary?.energy_cost == null ? 'Hesaplanamadı' : (toNumber(summary.energy_cost) ?? 'Hesaplanamadı')
              }
              unit={summary?.energy_cost == null ? '' : 'TL'}
              status="normal"
              icon={Zap}
            />
            <MetricTile
              label="Su tüketimi"
              value={summary ? (toNumber(summary.water_consumption_m3) ?? 'Veri yok') : 'Veri yok'}
              unit={summary ? 'm³' : ''}
              status="normal"
              icon={Droplets}
            />
          </View>

          <Text style={styles.section}>AI öneri özeti</Text>
          {pending ? <RecommendationCard item={pending} compact /> : <EmptyState message="Bekleyen kural tabanlı öneri yok." />}
          <MenuRow
            title="AI Karar Merkezi"
            subtitle="Tüm önerileri görüntüle ve yönet"
            href="/(tabs)/ai"
            icon={Brain}
          />

          <Text style={styles.section}>Son aktiviteler</Text>
          <EmptyState message="Aktivite geçmişi backend'de henüz yok." />
        </>
      ) : null}

      <View style={{ height: spacing.sm }} />
      <MenuRow title="Zaman çizelgesi" href="/schedule" icon={Activity} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  section: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
    marginTop: spacing.sm,
    marginBottom: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  system: {
    marginVertical: 10,
  },
  systemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  systemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
  },
  systemSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 17,
  },
})
