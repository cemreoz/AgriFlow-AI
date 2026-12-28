import { useState } from 'react'
import { Bell, Clock, LogOut, Settings, Shield } from 'lucide-react-native'
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native'

import { createTariff, updateTariff } from '@/api/endpoints'
import { AppHeader } from '@/components/layout/AppHeader'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, ErrorState, UnavailableState } from '@/components/ui/AsyncState'
import { Card } from '@/components/ui/Card'
import { FormField } from '@/components/ui/FormField'
import { MenuRow } from '@/components/ui/MenuRow'
import { colors, radius, spacing } from '@/constants/theme'
import { useApp } from '@/context/AppContext'
import { useAuth } from '@/context/AuthContext'

export default function ProfileScreen() {
  const { user, logout } = useAuth()
  const { tariffs, tariffsError, refreshTariffs } = useApp()
  const tariff = tariffs[0]
  const [hours, setHours] = useState({ dayStart: 6, dayEnd: 17, peakStart: 17, peakEnd: 22 })
  const [prices, setPrices] = useState({ tariff_name: '', day_price: '', peak_price: '', night_price: '' })
  const [hydratedTariffId, setHydratedTariffId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (tariff && tariff.id !== hydratedTariffId) {
    setHydratedTariffId(tariff.id)
    setHours({
      dayStart: tariff.day_start,
      dayEnd: tariff.day_end,
      peakStart: tariff.peak_start,
      peakEnd: tariff.peak_end,
    })
    setPrices({
      tariff_name: tariff.tariff_name,
      day_price: String(tariff.day_price),
      peak_price: String(tariff.peak_price),
      night_price: String(tariff.night_price),
    })
  }

  const adjust = (key: keyof typeof hours, delta: number) => {
    setHours((prev) => ({ ...prev, [key]: Math.min(23, Math.max(0, prev[key] + delta)) }))
  }

  const saveTariff = async () => {
    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      if (tariff) {
        await updateTariff(tariff.id, {
          tariff_name: prices.tariff_name || tariff.tariff_name,
          day_price: prices.day_price,
          peak_price: prices.peak_price,
          night_price: prices.night_price,
          day_start: hours.dayStart,
          day_end: hours.dayEnd,
          peak_start: hours.peakStart,
          peak_end: hours.peakEnd,
        })
      } else {
        await createTariff({
          tariff_name: prices.tariff_name || 'Varsayılan tarife',
          day_price: prices.day_price || '0',
          peak_price: prices.peak_price || '0',
          night_price: prices.night_price || '0',
          day_start: hours.dayStart,
          day_end: hours.dayEnd,
          peak_start: hours.peakStart,
          peak_end: hours.peakEnd,
        })
      }
      await refreshTariffs()
      setMessage('Tarife kaydedildi.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tarife kaydedilemedi.')
    } finally {
      setSaving(false)
    }
  }

  const initials = (user?.full_name ?? '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return (
    <Screen>
      <AppHeader title="Profil ve Ayarlar" />

      <Card style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials || '—'}</Text>
        </View>
        <Text style={styles.name}>{user?.full_name ?? 'Kullanıcı'}</Text>
        <Text style={styles.email}>{user?.email ?? ''}</Text>
      </Card>

      <Text style={styles.section}>Tarife</Text>
      {tariffsError ? <ErrorState message={tariffsError} onRetry={() => void refreshTariffs()} /> : null}
      {!tariff ? <EmptyState message="Kayıtlı tarife yok. Aşağıdan oluşturabilirsiniz." /> : null}
      <Card>
        <FormField
          label="Tarife adı"
          value={prices.tariff_name}
          onChangeText={(tariff_name) => setPrices({ ...prices, tariff_name })}
        />
        <FormField
          label="Gündüz fiyatı"
          value={prices.day_price}
          onChangeText={(day_price) => setPrices({ ...prices, day_price })}
          keyboardType="decimal-pad"
        />
        <FormField
          label="Pik fiyatı"
          value={prices.peak_price}
          onChangeText={(peak_price) => setPrices({ ...prices, peak_price })}
          keyboardType="decimal-pad"
        />
        <FormField
          label="Gece fiyatı"
          value={prices.night_price}
          onChangeText={(night_price) => setPrices({ ...prices, night_price })}
          keyboardType="decimal-pad"
        />
        {(
          [
            ['Gündüz başlangıç', 'dayStart'] as const,
            ['Gündüz bitiş', 'dayEnd'] as const,
            ['Pik başlangıç', 'peakStart'] as const,
            ['Pik bitiş', 'peakEnd'] as const,
          ] as const
        ).map(([label, key]) => (
          <View key={key} style={styles.tariffRow}>
            <Text style={styles.tariffLabel}>{label}</Text>
            <View style={styles.tariffCtrl}>
              <Pressable style={styles.tariffBtn} onPress={() => adjust(key, -1)}>
                <Text style={styles.tariffBtnText}>−</Text>
              </Pressable>
              <Text style={styles.tariffVal}>{String(hours[key]).padStart(2, '0')}:00</Text>
              <Pressable style={styles.tariffBtn} onPress={() => adjust(key, 1)}>
                <Text style={styles.tariffBtnText}>+</Text>
              </Pressable>
            </View>
          </View>
        ))}
        <Text style={styles.tariffNote}>
          Gece tarifesi pik ve gündüz dışındaki saatleri kapsar (gece yarısını geçen aralıklar dahil).
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {message ? <Text style={styles.ok}>{message}</Text> : null}
        <Pressable style={styles.saveBtn} onPress={saveTariff} disabled={saving}>
          <Text style={styles.saveText}>{saving ? 'Kaydediliyor...' : 'Tarifeyi kaydet'}</Text>
        </Pressable>
      </Card>

      <Text style={styles.section}>Bildirimler</Text>
      <Card style={styles.toggleCard}>
        <View style={styles.toggleRow}>
          <Bell size={18} color={colors.primary} />
          <Text style={styles.toggleLabel}>Anlık bildirimler</Text>
          <Switch value={false} disabled trackColor={{ true: colors.primary, false: colors.border }} />
        </View>
        <View style={styles.toggleRow}>
          <Clock size={18} color={colors.primary} />
          <Text style={styles.toggleLabel}>Haftalık özet</Text>
          <Switch value={false} disabled trackColor={{ true: colors.primary, false: colors.border }} />
        </View>
      </Card>
      <UnavailableState message="Anlık bildirim ve haftalık özet backend'de henüz yok." />

      <MenuRow title="Bildirim geçmişi" href="/notifications" icon={Bell} />
      <MenuRow title="Gizlilik" subtitle="Bu özellik henüz kullanılamıyor" icon={Shield} onPress={() => {}} />
      <MenuRow title="Uygulama" subtitle="Sürüm 1.0.0" icon={Settings} onPress={() => {}} />
      <Pressable style={styles.logout} onPress={() => void logout()}>
        <LogOut size={18} color={colors.critical} />
        <Text style={styles.logoutText}>Çıkış yap</Text>
      </Pressable>
      <View style={{ height: spacing.sm }} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  profile: {
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textMain,
  },
  email: {
    fontSize: 13,
    color: colors.primary,
    marginTop: 8,
  },
  section: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 8,
    marginTop: 4,
  },
  tariffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tariffLabel: {
    fontSize: 13,
    color: colors.textMain,
    flex: 1,
  },
  tariffCtrl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tariffBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: `${colors.primary}14`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tariffBtnText: {
    fontSize: 18,
    color: colors.primary,
    fontWeight: '600',
  },
  tariffVal: {
    minWidth: 52,
    textAlign: 'center',
    fontWeight: '700',
    color: colors.textMain,
  },
  tariffNote: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 10,
    lineHeight: 16,
  },
  toggleCard: {
    marginBottom: 10,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
  },
  toggleLabel: {
    flex: 1,
    fontSize: 14,
    color: colors.textMain,
  },
  error: {
    color: colors.critical,
    marginTop: 8,
  },
  ok: {
    color: colors.primary,
    marginTop: 8,
  },
  saveBtn: {
    marginTop: 12,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveText: {
    color: '#fff',
    fontWeight: '700',
  },
  logout: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  logoutText: {
    color: colors.critical,
    fontWeight: '700',
  },
})
