import { useRouter } from 'expo-router'
import { ChevronRight, LucideIcon } from 'lucide-react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { Card } from '@/components/ui/Card'
import { colors } from '@/constants/theme'

export function MenuRow({
  title,
  subtitle,
  href,
  icon: Icon,
  onPress,
}: {
  title: string
  subtitle?: string
  href?: string
  icon: LucideIcon
  onPress?: () => void
}) {
  const router = useRouter()

  return (
    <Pressable
      onPress={() => {
        if (onPress) onPress()
        else if (href) router.push(href as never)
      }}
    >
      <Card style={styles.row}>
        <View style={styles.iconWrap}>
          <Icon size={20} color={colors.primary} />
        </View>
        <View style={styles.text}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
        </View>
        <ChevronRight size={20} color={colors.textSecondary} />
      </Card>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
    paddingVertical: 14,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: `${colors.primary}14`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMain,
  },
  sub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
})