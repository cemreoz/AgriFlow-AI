import AsyncStorage from '@react-native-async-storage/async-storage'
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import {
  defaultRecommendations,
  defaultTariffSettings,
  greenhouses,
  notifications as seedNotifications,
} from '@/data/mockData'
import type { AIRecommendation, Greenhouse, NotificationItem, RecommendationStatus, TariffSettings } from '@/types'

const STORAGE_KEY = '@agriflow_prototype_v1'

interface PersistedState {
  selectedGreenhouseId: string
  recommendations: AIRecommendation[]
  notifications: NotificationItem[]
  tariff: TariffSettings
}

interface AppContextValue extends PersistedState {
  selectedGreenhouse: Greenhouse
  unreadCount: number
  setSelectedGreenhouseId: (id: string) => void
  updateRecommendationStatus: (id: string, status: RecommendationStatus) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  setTariff: (t: TariffSettings) => void
  hydrated: boolean
}

const AppContext = createContext<AppContextValue | null>(null)

const defaultPersisted: PersistedState = {
  selectedGreenhouseId: greenhouses[0].id,
  recommendations: defaultRecommendations,
  notifications: seedNotifications,
  tariff: defaultTariffSettings,
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(defaultPersisted)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as Partial<PersistedState>
            setState({ ...defaultPersisted, ...parsed })
          } catch {
            setState(defaultPersisted)
          }
        }
      })
      .finally(() => setHydrated(true))
  }, [])

  const persist = useCallback((updater: (prev: PersistedState) => PersistedState) => {
    setState((prev) => {
      const next = updater(prev)
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {})
      return next
    })
  }, [])

  const setSelectedGreenhouseId = useCallback(
    (id: string) => persist((prev) => ({ ...prev, selectedGreenhouseId: id })),
    [persist],
  )

  const updateRecommendationStatus = useCallback(
    (id: string, status: RecommendationStatus) => {
      persist((prev) => ({
        ...prev,
        recommendations: prev.recommendations.map((r) => (r.id === id ? { ...r, status } : r)),
      }))
    },
    [persist],
  )

  const markNotificationRead = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      }))
    },
    [persist],
  )

  const markAllNotificationsRead = useCallback(() => {
    persist((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }))
  }, [persist])

  const setTariff = useCallback(
    (tariff: TariffSettings) => persist((prev) => ({ ...prev, tariff })),
    [persist],
  )

  const selectedGreenhouse = useMemo(
    () => greenhouses.find((g) => g.id === state.selectedGreenhouseId) ?? greenhouses[0],
    [state.selectedGreenhouseId],
  )

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications],
  )

  const value = useMemo<AppContextValue>(
    () => ({
      ...state,
      selectedGreenhouse,
      unreadCount,
      setSelectedGreenhouseId,
      updateRecommendationStatus,
      markNotificationRead,
      markAllNotificationsRead,
      setTariff,
      hydrated,
    }),
    [
      state,
      selectedGreenhouse,
      unreadCount,
      setSelectedGreenhouseId,
      updateRecommendationStatus,
      markNotificationRead,
      markAllNotificationsRead,
      setTariff,
      hydrated,
    ],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}