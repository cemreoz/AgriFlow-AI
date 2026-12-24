import { StyleSheet, Text, View } from 'react-native'

import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { MetricBadge } from '@/components/ui/StatusBadge'
import { sensors, systemIntegrations } from '@/data/mockData'
import { colors } from '@/constants/theme'

export default function SensorsScreen() {
  return (
    <Screen>
      <Text style={styles.section}>Sistem bileşenleri</Text>
      {systemIntegrations.map((s) => (
        <Card key={s.id} style={styles.card}>
          <Text style={styles.name}>{s.name}</Text>
          <Text style={styles.status}>{s.statusText}</Text>
          <Text style={styles.detail}>{s.detail}</Text>
        </Card>
      ))}

      <Text style={styles.section}>Sensörler</Text>
      {sensors.map((s) => (
        <Card key={s.id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.name}>{s.name}</Text>
            <MetricBadge status={s.status} />
          </View>
          <Text style={styles.reading}>
            {s.value} {s.unit}
          </Text>
          <Text style={styles.detail}>
            {s.location} · Kalite %{s.quality} · {s.lastUpdate}
          </Text>
        </Card>
      ))}
    </Screen>
  )
}

const styles = StyleSheet.create({
  section: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 10,
    marginTop: 4,
  },
  card: {
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
    flex: 1,
  },
  status: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.warning,
    marginTop: 6,
  },
  reading: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 8,
  },
  detail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 17,
  },
})