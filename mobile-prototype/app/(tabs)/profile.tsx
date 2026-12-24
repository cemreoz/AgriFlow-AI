import { useState } from 'react'
import { Bell, Clock, Settings, Shield } from 'lucide-react-native'
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native'

import { AppHeader } from '@/components/layout/AppHeader'
import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { MenuRow } from '@/components/ui/MenuRow'
import { profileUser } from '@/data/mockData'
import { colors, radius, spacing } from '@/constants/theme'
import { useApp } from '@/context/AppContext'

export default function ProfileScreen() {
  const { tariff, setTariff } = useApp()
  const [pushEnabled, setPushEnabled] = useState(true)
  const [weeklyDigest, setWeeklyDigest] = useState(false)

  const adjust = (key: keyof typeof tariff, delta: number) => {
    const next = Math.min(23, Math.max(0, tariff[key] + delta))
    setTariff({ ...tariff, [key]: next })
  }

  return (
    <Screen>
      <AppHeader title="Profil ve Ayarlar" />

      <Card style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>MK</Text>
        </View>
        <Text style={styles.name}>{profileUser.name}</Text>
        <Text style={styles.role}>{profileUser.role}</Text>
        <Text style={styles.email}>{profileUser.email}</Text>
        <Text style={styles.company}>{profileUser.company}</Text>
      </Card>

      <Text style={styles.section}>Tarife saatleri</Text>
      <Card>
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
              <Text style={styles.tariffVal}>{String(tariff[key]).padStart(2, '0')}:00</Text>
              <Pressable style={styles.tariffBtn} onPress={() => adjust(key, 1)}>
                <Text style={styles.tariffBtnText}>+</Text>
              </Pressable>
            </View>
          </View>
        ))}
        <Text style={styles.tariffNote}>
          Gece tarifesi pik ve gündüz dışındaki saatleri kapsar (gece yarısını geçen aralıklar dahil).
        </Text>
      </Card>

      <Text style={styles.section}>Bildirimler</Text>
      <Card style={styles.toggleCard}>
        <View style={styles.toggleRow}>
          <Bell size={18} color={colors.primary} />
          <Text style={styles.toggleLabel}>Anlık bildirimler</Text>
          <Switch
            value={pushEnabled}
            onValueChange={setPushEnabled}
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </View>
        <View style={styles.toggleRow}>
          <Clock size={18} color={colors.primary} />
          <Text style={styles.toggleLabel}>Haftalık özet</Text>
          <Switch
            value={weeklyDigest}
            onValueChange={setWeeklyDigest}
            trackColor={{ true: colors.primary, false: colors.border }}
          />
        </View>
      </Card>

      <MenuRow title="Bildirim geçmişi" href="/notifications" icon={Bell} />
      <MenuRow title="Gizlilik" subtitle="Veri kullanımı ve erişim" icon={Shield} onPress={() => {}} />
      <MenuRow title="Uygulama" subtitle="Sürüm 1.0.0" icon={Settings} onPress={() => {}} />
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
  role: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  email: {
    fontSize: 13,
    color: colors.primary,
    marginTop: 8,
  },
  company: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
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
})