import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { pickCsvFile } from '@/api/csv'
import { importMeasurementsCsv, listMeasurements } from '@/api/endpoints'
import { formatDateTimeTR, sensorTypeLabel, sourceLabel, toNumber } from '@/api/mappers'
import type { CsvImportResult, MeasurementPublic, SensorType } from '@/api/types'
import { GreenhousePicker } from '@/components/layout/GreenhousePicker'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, ErrorState, LoadingState, UnavailableState } from '@/components/ui/AsyncState'
import { Card } from '@/components/ui/Card'
import { useApp } from '@/context/AppContext'
import { colors, radius } from '@/constants/theme'

const SENSOR_TYPES: SensorType[] = [
  'temperature',
  'humidity',
  'co2',
  'soil_moisture',
  'vpd',
  'energy_kwh',
  'water_m3',
]

export default function SensorsScreen() {
  const { selectedGreenhouse } = useApp()
  const [sensorType, setSensorType] = useState<SensorType | ''>('')
  const [measurements, setMeasurements] = useState<MeasurementPublic[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<CsvImportResult | null>(null)

  const load = async () => {
    if (!selectedGreenhouse) return
    try {
      const items = await listMeasurements(selectedGreenhouse.id, {
        sensor_type: sensorType || undefined,
        limit: 200,
      })
      setError(null)
      setMeasurements(items)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ölçümler yüklenemedi.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      await load()
      if (cancelled) return
    })()
    return () => {
      cancelled = true
    }
    // load is recreated each render; greenhouse and sensor type are the fetch keys.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedGreenhouse, sensorType])

  const onImport = async () => {
    if (!selectedGreenhouse) return
    const file = await pickCsvFile()
    if (!file) return
    setImporting(true)
    setError(null)
    try {
      const result = await importMeasurementsCsv(selectedGreenhouse.id, file)
      setImportResult(result)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV yüklenemedi.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <Screen>
      <GreenhousePicker />

      <Text style={styles.section}>Sistem bileşenleri</Text>
      <UnavailableState message="IoT ağ geçidi, Priva ve Ridder entegrasyonları bu aşamada kullanılamıyor." />

      <Text style={styles.section}>CSV içe aktarma</Text>
      <Pressable style={styles.btn} onPress={() => void onImport()} disabled={!selectedGreenhouse || importing}>
        <Text style={styles.btnText}>{importing ? 'Yükleniyor...' : 'CSV dosyası seç ve yükle'}</Text>
      </Pressable>
      {importResult ? (
        <Card style={styles.card}>
          <Text style={styles.name}>Yükleme sonucu</Text>
          <Text style={styles.detail}>
            Başarılı satır: {importResult.imported} · Hatalı satır: {importResult.failed}
          </Text>
          {importResult.errors.slice(0, 5).map((item) => (
            <Text key={`${item.row}-${item.detail}`} style={styles.detail}>
              Satır {item.row}: {item.detail}
            </Text>
          ))}
        </Card>
      ) : null}

      <Text style={styles.section}>Sensör türü</Text>
      <View style={styles.filters}>
        <Pressable style={[styles.chip, sensorType === '' && styles.chipActive]} onPress={() => setSensorType('')}>
          <Text style={[styles.chipText, sensorType === '' && styles.chipTextActive]}>Tümü</Text>
        </Pressable>
        {SENSOR_TYPES.map((type) => (
          <Pressable
            key={type}
            style={[styles.chip, sensorType === type && styles.chipActive]}
            onPress={() => setSensorType(type)}
          >
            <Text style={[styles.chipText, sensorType === type && styles.chipTextActive]}>{sensorTypeLabel(type)}</Text>
          </Pressable>
        ))}
      </View>

      {loading ? <LoadingState message="Ölçümler yükleniyor..." /> : null}
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : null}
      {!selectedGreenhouse ? <EmptyState message="Sensör verisi için sera seçin." /> : null}
      {!loading && selectedGreenhouse && measurements.length === 0 ? (
        <EmptyState message="Bu sera için ölçüm kaydı yok." />
      ) : null}

      {measurements.map((item) => (
        <Card key={item.id} style={styles.card}>
          <Text style={styles.name}>{sensorTypeLabel(item.sensor_type)}</Text>
          <Text style={styles.reading}>
            {toNumber(item.value) ?? item.value} {item.unit}
          </Text>
          <Text style={styles.detail}>
            {sourceLabel(item.source)} · {formatDateTimeTR(item.recorded_at)}
          </Text>
          <Text style={styles.detail}>Bu kayıt canlı IoT verisi değildir.</Text>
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
    marginTop: 8,
  },
  card: {
    marginBottom: 10,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
    flex: 1,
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
  btn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 10,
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
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  chipTextActive: {
    color: colors.primary,
  },
})
