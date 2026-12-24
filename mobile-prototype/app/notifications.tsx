import { BellOff } from 'lucide-react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { useApp } from '@/context/AppContext'
import { colors } from '@/constants/theme'

const typeColor = {
  info: colors.primary,
  warning: colors.warning,
  success: colors.success,
}

export default function NotificationsScreen() {
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp()

  return (
    <Screen>
      <Pressable style={styles.markAll} onPress={markAllNotificationsRead}>
        <BellOff size={16} color={colors.primary} />
        <Text style={styles.markAllText}>Tümünü okundu işaretle</Text>
      </Pressable>

      {notifications.map((n) => (
        <Pressable key={n.id} onPress={() => markNotificationRead(n.id)}>
          <Card style={[styles.card, !n.read && styles.unread]}>
            <View style={styles.dotRow}>
              <View style={[styles.dot, { backgroundColor: typeColor[n.type] }]} />
              <Text style={styles.title}>{n.title}</Text>
            </View>
            <Text style={styles.message}>{n.message}</Text>
            <Text style={styles.time}>{n.time}</Text>
          </Card>
        </Pressable>
      ))}
    </Screen>
  )
}

const styles = StyleSheet.create({
  markAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  markAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  card: {
    marginBottom: 10,
    opacity: 0.85,
  },
  unread: {
    opacity: 1,
    borderColor: colors.primary,
  },
  dotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
    flex: 1,
  },
  message: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 18,
  },
  time: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 8,
  },
})