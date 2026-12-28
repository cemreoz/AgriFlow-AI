import { useRouter, useSegments } from 'expo-router'
import { useEffect } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'

import { getToken } from '@/api/client'
import { ErrorState } from '@/components/ui/AsyncState'
import { colors } from '@/constants/theme'
import { useAuth } from '@/context/AuthContext'

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading, restoreError, retryRestore } = useAuth()
  const segments = useSegments()
  const router = useRouter()
  const waitingForSession = Boolean(restoreError && getToken())

  useEffect(() => {
    if (loading || waitingForSession) return
    const current = String(segments[0] ?? '')
    const inAuthScreen = current === 'login' || current === 'register'
    if (!user && !inAuthScreen) router.replace('/login' as never)
    if (user && inAuthScreen) router.replace('/')
  }, [loading, user, segments, router, waitingForSession])

  return (
    <View style={styles.root}>
      {children}
      {loading ? (
        <View style={styles.overlay}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : null}
      {!loading && waitingForSession ? (
        <View style={styles.overlay}>
          <ErrorState message={restoreError ?? 'Oturum geri yüklenemedi.'} onRetry={() => void retryRestore()} />
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: 24,
  },
})
