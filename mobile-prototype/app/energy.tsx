import { useEffect, useState } from 'react'
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native'

import { createTariff, deleteTariff, getDailySavings, getSavingsSummary, updateTariff } from '@/api/endpoints'
import { toNumber } from '@/api/mappers'
import type { DailySavingsResponse, SavingsSummary } from '@/api/types'
import { GreenhousePicker } from '@/components/layout/GreenhousePicker'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/AsyncState'
import { Card } from '@/components/ui/Card'
import { FormField } from '@/components/ui/FormField'
import { SimpleBarChart } from '@/components/ui/SimpleBarChart'
import { useApp } from '@/context/AppContext'
import { colors, radius } from '@/constants/theme'

export default function EnergyScreen() {
  const { selectedGreenhouse, tariffs, tariffsError, refreshTariffs } = useApp()
  const [summary, setSummary] = useState<SavingsSummary | null>(null)
  const [daily, setDaily] = useState<DailySavingsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({ tariff_name: '', day_price: '', peak_price: '', night_price: '' })
  const [editingId, setEditingId] = useState<string | null>(null)

  const load = async (greenhouseId: string) => {
    const [nextSummary, nextDaily] = await Promise.all([getSavingsSummary(greenhouseId), getDailySavings(greenhouseId)])
    setSummary(nextSummary)
    setDaily(nextDaily)
  }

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
        if (!cancelled) setError(err instanceof Error ? err.message : 'Enerji verileri yüklenemedi.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedGreenhouse])

  const onCreate = async () => {
    try {
      await createTariff({ ...form, greenhouse_id: selectedGreenhouse?.id ?? null })
      await refreshTariffs()
      if (selectedGreenhouse) await load(selectedGreenhouse.id)
      setForm({ tariff_name: '', day_price: '', peak_price: '', night_price: '' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tarife oluşturulamadı.')
    }
  }

  const onUpdate = async (id: string) => {
    try {
      await updateTariff(id, form)
      await refreshTariffs()
      if (selectedGreenhouse) await load(selectedGreenhouse.id)
      setEditingId(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tarife güncellenemedi.')
    }
  }

  const onDelete = (id: string) => {
    Alert.alert('Tarifeyi sil', 'Bu tarife silinsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await deleteTariff(id)
              await refreshTariffs()
              if (selectedGreenhouse) await load(selectedGreenhouse.id)
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Tarife silinemedi.')
            }
          })()
        },
      },
    ])
  }

  if (!selectedGreenhouse) {
    return (
      <Screen>
        <EmptyState message="Enerji verisi için sera seçin." />
      </Screen>
    )
  }

  const chartData =
    daily?.days.map((row) => ({
      label: row.date.slice(5),
      value: toNumber(row.energy_consumption_kwh) ?? 0,
    })) ?? []

  return (
    <Screen>
      <GreenhousePicker />
      {loading ? <LoadingState message="Enerji verileri yükleniyor..." /> : null}
      {error ? <ErrorState message={error} /> : null}
      {tariffsError ? <ErrorState message={tariffsError} /> : null}

      <View style={styles.grid}>
        <SummaryTile
          label="Enerji tüketimi"
          value={`${toNumber(summary?.energy_consumption_kwh) ?? '—'} kWh`}
        />
        <SummaryTile
          label="Enerji maliyeti"
          value={summary?.energy_cost == null ? 'Hesaplanamadı' : `${toNumber(summary.energy_cost) ?? '—'} TL`}
        />
        <SummaryTile
          label="Tahmini tasarruf"
          value={
            summary?.estimated_savings == null ? 'Hesaplanamadı' : `${toNumber(summary.estimated_savings) ?? '—'} TL`
          }
          highlight
        />
        <SummaryTile label="Gerçekleşmiş tasarruf" value="Hesaplanamadı" />
      </View>

      <Card style={styles.chartCard}>
        <Text style={styles.cardTitle}>Günlük tüketim</Text>
        {chartData.length === 0 ? (
          <EmptyState message="Enerji ölçümü yok." />
        ) : (
          <SimpleBarChart data={chartData} />
        )}
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Text style={styles.cardTitle}>Hesap notları</Text>
        {(summary?.calculation_notes ?? []).length === 0 ? (
          <Text style={styles.note}>Hesap notu yok.</Text>
        ) : (
          summary?.calculation_notes.map((note) => (
            <Text key={note} style={styles.note}>
              • {note}
            </Text>
          ))
        )}
        <Text style={styles.note}>Veri kaynağı: {summary?.data_source ?? 'yok'}</Text>
        <Text style={styles.note}>
          Tahmini tasarruf teorik tahmindir. Gerçekleşmiş tasarruf bu aşamada hesaplanmıyor.
        </Text>
      </Card>

      <Text style={styles.cardTitle}>Tarifeler</Text>
      {tariffs.length === 0 ? <EmptyState message="Kayıtlı tarife yok." /> : null}
      {tariffs.map((tariff) => (
        <Card key={tariff.id} style={{ marginBottom: 10 }}>
          <Text style={styles.tariffName}>{tariff.tariff_name}</Text>
          <Text style={styles.note}>
            Gündüz {String(tariff.day_price)} · Pik {String(tariff.peak_price)} · Gece {String(tariff.night_price)}{' '}
            {tariff.currency}
          </Text>
          <View style={styles.row}>
            <Pressable
              onPress={() => {
                setEditingId(tariff.id)
                setForm({
                  tariff_name: tariff.tariff_name,
                  day_price: String(tariff.day_price),
                  peak_price: String(tariff.peak_price),
                  night_price: String(tariff.night_price),
                })
              }}
            >
              <Text style={styles.link}>Düzenle</Text>
            </Pressable>
            <Pressable onPress={() => onDelete(tariff.id)}>
              <Text style={styles.delete}>Sil</Text>
            </Pressable>
          </View>
        </Card>
      ))}

      <Card>
        <Text style={styles.cardTitle}>{editingId ? 'Tarifeyi düzenle' : 'Tarife ekle'}</Text>
        <FormField label="Ad" value={form.tariff_name} onChangeText={(tariff_name) => setForm({ ...form, tariff_name })} />
        <FormField
          label="Gündüz fiyatı"
          value={form.day_price}
          onChangeText={(day_price) => setForm({ ...form, day_price })}
          keyboardType="decimal-pad"
        />
        <FormField
          label="Pik fiyatı"
          value={form.peak_price}
          onChangeText={(peak_price) => setForm({ ...form, peak_price })}
          keyboardType="decimal-pad"
        />
        <FormField
          label="Gece fiyatı"
          value={form.night_price}
          onChangeText={(night_price) => setForm({ ...form, night_price })}
          keyboardType="decimal-pad"
        />
        <Pressable style={styles.btn} onPress={() => (editingId ? void onUpdate(editingId) : void onCreate())}>
          <Text style={styles.btnText}>{editingId ? 'Tarifeyi güncelle' : 'Tarife ekle'}</Text>
        </Pressable>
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

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
    marginTop: 10,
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
    fontSize: 16,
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
  note: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 17,
  },
  tariffName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
  },
  row: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  link: {
    color: colors.primary,
    fontWeight: '700',
  },
  delete: {
    color: colors.critical,
    fontWeight: '700',
  },
  btn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
  },
})
