import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { StatusBar } from 'expo-status-bar'

import { AuthGate } from '@/components/auth/AuthGate'
import { AppProvider } from '@/context/AppContext'
import { AuthProvider } from '@/context/AuthContext'
import { colors } from '@/constants/theme'

export { ErrorBoundary } from 'expo-router'

SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync()
  }, [])

  return (
    <AuthProvider>
      <AppProvider>
        <AuthGate>
          <StatusBar style="dark" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: colors.background },
              headerTintColor: colors.textMain,
              headerTitleStyle: { fontWeight: '700' },
              contentStyle: { backgroundColor: colors.background },
            }}
          >
            <Stack.Screen name="login" options={{ headerShown: false }} />
            <Stack.Screen name="register" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="greenhouse/[id]" options={{ title: 'Sera Detayı' }} />
            <Stack.Screen name="ai/[id]" options={{ title: 'Öneri Detayı' }} />
            <Stack.Screen name="schedule" options={{ title: 'Akıllı Zaman Çizelgesi' }} />
            <Stack.Screen name="energy" options={{ title: 'Enerji ve Maliyet' }} />
            <Stack.Screen name="water" options={{ title: 'Su ve Sulama' }} />
            <Stack.Screen name="history" options={{ title: 'Geçmiş Analizler' }} />
            <Stack.Screen name="reports" options={{ title: 'Raporlar' }} />
            <Stack.Screen name="sensors" options={{ title: 'Sensör ve Sistem Durumu' }} />
            <Stack.Screen name="notifications" options={{ title: 'Bildirimler' }} />
            <Stack.Screen name="+not-found" />
          </Stack>
        </AuthGate>
      </AppProvider>
    </AuthProvider>
  )
}
