import { useRouter } from 'expo-router'
import { MapPin, Sprout } from 'lucide-react-native'
import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { createGreenhouse } from '@/api/endpoints'
import type { HealthStatus } from '@/api/types'
import { AppHeader } from '@/components/layout/AppHeader'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/AsyncState'
import { Card } from '@/components/ui/Card'
import { FormField } from '@/components/ui/FormField'
import { MetricBadge } from '@/components/ui/StatusBadge'
import { useApp } from '@/context/AppContext'
import { colors, radius, spacing } from '@/constants/theme'

const emptyForm = {
  name: '',
  location: '',
  area: '',
  crop_type: '',
  growth_stage: '',
  status: 'normal' as HealthStatus,
}

export default function GreenhousesScreen() {
  const router = useRouter()
  const { greenhouses, greenhousesLoading, greenhousesError, refreshGreenhouses, setSelectedGreenhouseId } = useApp()
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onCreate = async () => {
    setSaving(true)
    setError(null)
    try {
      const created = await createGreenhouse({
        ...form,
        growth_stage: form.growth_stage || null,
      })
      await refreshGreenhouses()
      setSelectedGreenhouseId(created.id)
      setForm(emptyForm)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sera oluşturulamadı.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Screen>
      <AppHeader title="Seralarım" subtitle="Aktif üretim alanları" />

      <Card style={styles.form}>
        <Text style={styles.formTitle}>Yeni sera</Text>
        <FormField label="Ad" value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
        <FormField label="Konum" value={form.location} onChangeText={(location) => setForm({ ...form, location })} />
        <FormField
          label="Alan (m²)"
          value={form.area}
          onChangeText={(area) => setForm({ ...form, area })}
          keyboardType="decimal-pad"
        />
        <FormField label="Ürün" value={form.crop_type} onChangeText={(crop_type) => setForm({ ...form, crop_type })} />
        <FormField
          label="Büyüme dönemi"
          value={form.growth_stage}
          onChangeText={(growth_stage) => setForm({ ...form, growth_stage })}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable style={styles.btn} onPress={onCreate} disabled={saving}>
          <Text style={styles.btnText}>{saving ? 'Kaydediliyor...' : 'Sera ekle'}</Text>
        </Pressable>
      </Card>

      {greenhousesLoading ? <LoadingState message="Seralar yükleniyor..." /> : null}
      {greenhousesError ? <ErrorState message={greenhousesError} onRetry={() => void refreshGreenhouses()} /> : null}
      {!greenhousesLoading && greenhouses.length === 0 ? (
        <EmptyState message="Kayıtlı sera yok. Yukarıdaki formdan ilk seranızı ekleyin." />
      ) : null}

      {greenhouses.map((g) => (
        <Pressable key={g.id} onPress={() => router.push(`/greenhouse/${g.id}` as never)}>
          <Card style={styles.card}>
            <View style={styles.head}>
              <Text style={styles.name}>{g.name}</Text>
              <MetricBadge status={g.health} />
            </View>
            <View style={styles.row}>
              <MapPin size={14} color={colors.textSecondary} />
              <Text style={styles.meta}>{g.location}</Text>
            </View>
            <View style={styles.row}>
              <Sprout size={14} color={colors.textSecondary} />
              <Text style={styles.meta}>
                {g.crop} · {g.growthStage}
              </Text>
            </View>
            <View style={styles.stats}>
              <Text style={styles.stat}>{g.areaM2.toLocaleString('tr-TR')} m²</Text>
              <Text style={styles.stat}>
                {g.temperature == null ? 'Sıcaklık yok' : `${g.temperature}°C`} ·{' '}
                {g.humidity == null ? 'nem yok' : `%${g.humidity} nem`}
              </Text>
              <Text style={styles.stat}>{g.blocks.length} blok</Text>
            </View>
          </Card>
        </Pressable>
      ))}
      <View style={{ height: spacing.sm }} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  form: {
    marginBottom: 12,
  },
  formTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 8,
  },
  error: {
    color: colors.critical,
    fontSize: 13,
    marginBottom: 8,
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
  card: {
    marginBottom: 12,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  name: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  meta: {
    fontSize: 13,
    color: colors.textSecondary,
    flex: 1,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  stat: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMain,
  },
})
