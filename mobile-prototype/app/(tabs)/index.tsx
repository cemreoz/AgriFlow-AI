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

import { RecommendationCard } from '@/components/ai/RecommendationCard'
import { AppHeader } from '@/components/layout/AppHeader'
import { GreenhousePicker } from '@/components/layout/GreenhousePicker'
import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { MetricBadge } from '@/components/ui/StatusBadge'
import { MetricTile } from '@/components/ui/MetricTile'
import { MenuRow } from '@/components/ui/MenuRow'
import { useApp } from '@/context/AppContext'
import { overviewMetrics, recentActivity, systemIntegrations } from '@/data/mockData'
import { colors, spacing } from '@/constants/theme'

export default function HomeScreen() {
  const { selectedGreenhouse, recommendations } = useApp()
  const pending = recommendations.find((r) => r.status === 'pending')
  const integrationOk = systemIntegrations.filter((s) => s.statusText.includes('Bağlı')).length

  return (
    <Screen>
      <AppHeader showBrand subtitle={`Hoş geldiniz, ${selectedGreenhouse.crop} üretimi`} />
      <GreenhousePicker />

      <Card style={styles.system}>
        <View style={styles.systemRow}>
          <Activity size={20} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.systemTitle}>Genel sistem durumu</Text>
            <Text style={styles.systemSub}>
              {integrationOk === 0
                ? 'Harici kontrol üniteleri yapılandırılmadı'
                : 'Kritik sensör okumaları normal aralıkta'}
            </Text>
          </View>
          <MetricBadge status={selectedGreenhouse.health} />
        </View>
      </Card>

      <Text style={styles.section}>İklim özeti</Text>
      <View style={styles.grid}>
        <MetricTile
          label="Sıcaklık"
          value={overviewMetrics.temperature.value}
          unit={overviewMetrics.temperature.unit}
          status={overviewMetrics.temperature.status}
          trend={overviewMetrics.temperature.trend}
          icon={Thermometer}
        />
        <MetricTile
          label="Bağıl nem"
          value={overviewMetrics.humidity.value}
          unit={overviewMetrics.humidity.unit}
          status={overviewMetrics.humidity.status}
          trend={overviewMetrics.humidity.trend}
          icon={Droplets}
        />
        <MetricTile
          label="CO₂"
          value={overviewMetrics.co2.value}
          unit={overviewMetrics.co2.unit}
          status={overviewMetrics.co2.status}
          trend={overviewMetrics.co2.trend}
          icon={Wind}
        />
        <MetricTile
          label="VPD"
          value={overviewMetrics.vpd.value}
          unit={overviewMetrics.vpd.unit}
          status={overviewMetrics.vpd.status}
          trend={overviewMetrics.vpd.trend}
          icon={Gauge}
        />
      </View>

      <Text style={styles.section}>Enerji ve su</Text>
      <View style={styles.grid}>
        <MetricTile
          label="Günlük enerji"
          value={overviewMetrics.dailyEnergyKwh.value}
          unit={overviewMetrics.dailyEnergyKwh.unit}
          status={overviewMetrics.dailyEnergyKwh.status}
          trend={overviewMetrics.dailyEnergyKwh.trend}
          icon={Zap}
        />
        <MetricTile
          label="Tahmini enerji maliyeti"
          value={overviewMetrics.estimatedEnergyCost.value}
          unit={overviewMetrics.estimatedEnergyCost.unit}
          status={overviewMetrics.estimatedEnergyCost.status}
          trend={overviewMetrics.estimatedEnergyCost.trend}
          icon={Zap}
        />
        <MetricTile
          label="Su tüketimi"
          value={overviewMetrics.waterDaily.value}
          unit={overviewMetrics.waterDaily.unit}
          status={overviewMetrics.waterDaily.status}
          trend={overviewMetrics.waterDaily.trend}
          icon={Droplets}
        />
      </View>

      <Text style={styles.section}>AI öneri özeti</Text>
      {pending ? <RecommendationCard item={pending} compact /> : null}
      <MenuRow
        title="AI Karar Merkezi"
        subtitle="Tüm önerileri görüntüle ve yönet"
        href="/(tabs)/ai"
        icon={Brain}
      />

      <Text style={styles.section}>Son aktiviteler</Text>
      <Card>
        {recentActivity.map((a, i) => (
          <View key={a.id} style={[styles.activityRow, i < recentActivity.length - 1 && styles.activityBorder]}>
            <Text style={styles.activityTime}>{a.time}</Text>
            <Text style={styles.activityMsg}>{a.message}</Text>
          </View>
        ))}
      </Card>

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
  activityRow: {
    paddingVertical: 10,
  },
  activityBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  activityTime: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  activityMsg: {
    fontSize: 13,
    color: colors.textMain,
    marginTop: 2,
    lineHeight: 18,
  },
})