import { ReactNode } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { colors, spacing } from '@/constants/theme'

export function Screen({
  children,
  scroll = true,
  noPad,
}: {
  children: ReactNode
  scroll?: boolean
  noPad?: boolean
}) {
  const insets = useSafeAreaInsets()
  const pad = noPad ? 0 : spacing.md

  if (!scroll) {
    return (
      <View style={[styles.fill, { paddingTop: insets.top, paddingHorizontal: pad }]}>
        {children}
      </View>
    )
  }

  return (
    <ScrollView
      style={styles.fill}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.sm,
        paddingBottom: spacing.xl + 8,
        paddingHorizontal: pad,
      }}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
})