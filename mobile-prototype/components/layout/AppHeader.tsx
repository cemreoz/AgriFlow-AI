import { useRouter } from 'expo-router'
import { Bell, ChevronLeft, Leaf } from 'lucide-react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { useApp } from '@/context/AppContext'
import { colors, spacing } from '@/constants/theme'

export function AppHeader({
  title,
  subtitle,
  showBack,
  showBrand,
}: {
  title?: string
  subtitle?: string
  showBack?: boolean
  showBrand?: boolean
}) {
  const router = useRouter()
  const { unreadCount } = useApp()

  return (
    <View style={styles.wrap}>
      <View style={styles.left}>
        {showBack ? (
          <Pressable onPress={() => router.back()} style={styles.iconBtn} hitSlop={8}>
            <ChevronLeft size={24} color={colors.textMain} />
          </Pressable>
        ) : showBrand ? (
          <View style={styles.brand}>
            <View style={styles.logo}>
              <Leaf size={18} color="#fff" />
            </View>
            <View>
              <Text style={styles.brandTitle}>AgriFlow AI</Text>
              {subtitle ? <Text style={styles.brandSub}>{subtitle}</Text> : null}
            </View>
          </View>
        ) : (
          <View style={styles.titleBlock}>
            {title ? <Text style={styles.title}>{title}</Text> : null}
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        )}
      </View>
      <Pressable onPress={() => router.push('/notifications')} style={styles.iconBtn}>
        <Bell size={22} color={colors.textMain} />
        {unreadCount > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount}</Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logo: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textMain,
  },
  brandSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textMain,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  iconBtn: {
    padding: 6,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.critical,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
})