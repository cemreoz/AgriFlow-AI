import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native'

import { Card } from '@/components/ui/Card'
import { colors, radius } from '@/constants/theme'

export function LoadingState({ message = 'Yükleniyor...' }: { message?: string }) {
  return (
    <Card style={styles.card}>
      <ActivityIndicator color={colors.primary} />
      <Text style={styles.text}>{message}</Text>
    </Card>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card style={styles.card}>
      <Text style={styles.error}>{message}</Text>
      {onRetry ? (
        <Pressable style={styles.btn} onPress={onRetry}>
          <Text style={styles.btnText}>Tekrar dene</Text>
        </Pressable>
      ) : null}
    </Card>
  )
}

export function EmptyState({ message }: { message: string }) {
  return (
    <Card style={styles.card}>
      <Text style={styles.text}>{message}</Text>
    </Card>
  )
}

export function UnavailableState({ message }: { message: string }) {
  return (
    <Card style={styles.card}>
      <Text style={styles.unavailableTitle}>Henüz kullanılamıyor</Text>
      <Text style={styles.text}>{message}</Text>
    </Card>
  )
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  text: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  error: {
    fontSize: 13,
    color: colors.critical,
    textAlign: 'center',
    lineHeight: 18,
  },
  unavailableTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
  },
  btn: {
    marginTop: 4,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },
})
