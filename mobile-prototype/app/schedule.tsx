import { useMemo } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { useApp } from '@/context/AppContext'
import { buildHourlySchedule } from '@/data/mockData'
import { colors } from '@/constants/theme'

const tariffColors: Record<string, string> = {
  gündüz: colors.primary,
  pik: colors.warning,
  gece: colors.textSecondary,
}

export default function ScheduleScreen() {
  const { tariff } = useApp()
  const hours = useMemo(() => buildHourlySchedule(tariff), [tariff])

  return (
    <Screen>
      <Text style={styles.legend}>
        Tarife: gündüz {String(tariff.dayStart).padStart(2, '0')}:00–{String(tariff.dayEnd).padStart(2, '0')}:00 · pik{' '}
        {String(tariff.peakStart).padStart(2, '0')}:00–{String(tariff.peakEnd).padStart(2, '0')}:00 · gece diğer saatler
      </Text>

      {hours.map((h) => (
        <Card key={h.hour} style={styles.row}>
          <View style={styles.timeCol}>
            <Text style={styles.time}>{h.label}</Text>
            <View style={[styles.chip, { backgroundColor: `${tariffColors[h.tariff]}22` }]}>
              <Text style={[styles.chipText, { color: tariffColors[h.tariff] }]}>
                {h.tariff} · {h.tariffTL} TL/kWh
              </Text>
            </View>
          </View>
          <View style={styles.plan}>
            <Text style={styles.planLine}>Isıtma: {h.heating}°C</Text>
            <Text style={styles.planLine}>Havalandırma: %{h.ventilation}</Text>
            <Text style={styles.planLine}>Sulama: {h.irrigation > 0 ? `%${h.irrigation}` : '—'}</Text>
          </View>
        </Card>
      ))}
    </Screen>
  )
}

const styles = StyleSheet.create({
  legend: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
    marginBottom: 12,
  },
  row: {
    marginBottom: 8,
    flexDirection: 'row',
    gap: 12,
  },
  timeCol: {
    width: 92,
  },
  time: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
  },
  chip: {
    marginTop: 6,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  chipText: {
    fontSize: 10,
    fontWeight: '600',
  },
  plan: {
    flex: 1,
  },
  planLine: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
})