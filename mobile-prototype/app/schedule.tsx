import { useMemo } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { buildTariffSchedule } from '@/api/tariffHours'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, UnavailableState } from '@/components/ui/AsyncState'
import { Card } from '@/components/ui/Card'
import { useApp } from '@/context/AppContext'
import { colors } from '@/constants/theme'

const tariffColors: Record<string, string> = {
  gündüz: colors.primary,
  pik: colors.warning,
  gece: colors.textSecondary,
}

export default function ScheduleScreen() {
  const { tariffs } = useApp()
  const tariff = tariffs[0]
  const hours = useMemo(() => (tariff ? buildTariffSchedule(tariff) : []), [tariff])

  return (
    <Screen>
      {!tariff ? <EmptyState message="Zaman çizelgesi için kayıtlı tarife yok." /> : null}
      {tariff ? (
        <Text style={styles.legend}>
          Tarife: gündüz {String(tariff.day_start).padStart(2, '0')}:00–{String(tariff.day_end).padStart(2, '0')}:00 · pik{' '}
          {String(tariff.peak_start).padStart(2, '0')}:00–{String(tariff.peak_end).padStart(2, '0')}:00 · gece diğer saatler
        </Text>
      ) : null}

      <UnavailableState message="Isıtma, havalandırma ve sulama planı backend'de henüz yok. Aşağıda yalnızca gerçek tarife saatleri gösterilir." />

      {hours.map((h) => (
        <Card key={h.hour} style={styles.row}>
          <View style={styles.timeCol}>
            <Text style={styles.time}>{h.label}</Text>
            <View style={[styles.chip, { backgroundColor: `${tariffColors[h.tariff]}22` }]}>
              <Text style={[styles.chipText, { color: tariffColors[h.tariff] }]}>
                {h.tariff} · {h.price == null ? '—' : `${h.price} TL/kWh`}
              </Text>
            </View>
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
    width: 160,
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
})
