import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { defaultRecommendations, greenhouses, notifications as defaultNotifications } from '../data/mockData'
import { useLocalStorage } from '../hooks/useLocalStorage'
import type {
  AIRecommendation,
  NotificationItem,
  RecommendationStatus,
  TariffSettings,
} from '../types'

interface ToastMessage {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}

interface AppContextValue {
  selectedGreenhouseId: string
  setSelectedGreenhouseId: (id: string) => void
  selectedGreenhouse: (typeof greenhouses)[0]
  recommendations: AIRecommendation[]
  updateRecommendationStatus: (id: string, status: RecommendationStatus) => void
  notifications: NotificationItem[]
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  tariffSettings: TariffSettings
  setTariffSettings: (s: TariffSettings) => void
  settingsOpen: boolean
  setSettingsOpen: (open: boolean) => void
  toasts: ToastMessage[]
  addToast: (message: string, type?: ToastMessage['type']) => void
  dismissToast: (id: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [selectedGreenhouseId, setSelectedGreenhouseId] = useLocalStorage(
    'agriflow-greenhouse',
    greenhouses[0].id,
  )
  const [recommendations, setRecommendations] = useLocalStorage<AIRecommendation[]>(
    'agriflow-recommendations',
    defaultRecommendations,
  )
  const [notifications, setNotifications] = useLocalStorage<NotificationItem[]>(
    'agriflow-notifications',
    defaultNotifications,
  )
  const [tariffSettings, setTariffSettings] = useLocalStorage<TariffSettings>('agriflow-tariff', {
    dayStart: 6,
    dayEnd: 17,
    peakEnd: 22,
  })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const selectedGreenhouse = useMemo(
    () => greenhouses.find((g) => g.id === selectedGreenhouseId) ?? greenhouses[0],
    [selectedGreenhouseId],
  )

  const updateRecommendationStatus = useCallback(
    (id: string, status: RecommendationStatus) => {
      setRecommendations((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status } : r)),
      )
    },
    [setRecommendations],
  )

  const markNotificationRead = useCallback(
    (id: string) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
      )
    },
    [setNotifications],
  )

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }, [setNotifications])

  const addToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'success') => {
      const id = `toast-${Date.now()}`
      setToasts((prev) => [...prev.slice(-4), { id, message, type }])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 4000)
    },
    [setToasts],
  )

  const dismissToast = useCallback(
    (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id)),
    [setToasts],
  )

  const value: AppContextValue = {
    selectedGreenhouseId,
    setSelectedGreenhouseId,
    selectedGreenhouse,
    recommendations,
    updateRecommendationStatus,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    tariffSettings,
    setTariffSettings,
    settingsOpen,
    setSettingsOpen,
    toasts,
    addToast,
    dismissToast,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}