import { StyleSheet, Text, View } from 'react-native'

import { colors, radius } from '@/constants/theme'

interface BarItem {
  label: string
  value: number
}

export function SimpleBarChart({
  data,
  unit,
  color = colors.primary,
  maxValue,
}: {
  data: BarItem[]
  unit?: string
  color?: string
  maxValue?: number
}) {
  const peak = maxValue ?? Math.max(...data.map((d) => d.value), 1)

  return (
    <View style={styles.wrap}>
      {data.map((item) => {
        const height = Math.max(6, (item.value / peak) * 88)
        return (
          <View key={item.label} style={styles.col}>
            <Text style={styles.value}>
              {item.value}
              {unit ? unit : ''}
            </Text>
            <View style={[styles.bar, { height, backgroundColor: color }]} />
            <Text style={styles.label} numberOfLines={1}>
              {item.label}
            </Text>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
    minHeight: 120,
    paddingTop: 8,
  },
  col: {
    flex: 1,
    alignItems: 'center',
    maxWidth: 48,
  },
  bar: {
    width: '72%',
    borderRadius: radius.sm,
    minWidth: 14,
  },
  label: {
    marginTop: 6,
    fontSize: 10,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  value: {
    fontSize: 9,
    color: colors.textSecondary,
    marginBottom: 4,
  },
})