import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiError } from '../api/client'
import {
  listBlocks,
  listGreenhouses,
  listMeasurements,
  listRecommendations,
  listTariffs,
  updateRecommendationStatus as patchRecommendationStatus,
} from '../api/endpoints'
import { mapGreenhouse } from '../api/mappers'
import type { RecommendationPublic, TariffPublic } from '../api/types'
import { useLocalStorage } from '../hooks/useLocalStorage'
import type { Greenhouse, NotificationItem, RecommendationStatus } from '../types'

interface ToastMessage {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}

interface AppContextValue {
  selectedGreenhouseId: string
  setSelectedGreenhouseId: (id: string | ((prev: string) => string)) => void
  selectedGreenhouse: Greenhouse | null
  greenhouses: Greenhouse[]
  greenhousesLoading: boolean
  greenhousesError: string | null
  refreshGreenhouses: () => Promise<void>
  recommendations: RecommendationPublic[]
  recommendationsLoading: boolean
  recommendationsError: string | null
  refreshRecommendations: () => Promise<void>
  updateRecommendationStatus: (id: string, status: RecommendationStatus) => Promise<void>
  tariffs: TariffPublic[]
  tariffsError: string | null
  refreshTariffs: () => Promise<void>
  notifications: NotificationItem[]
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  settingsOpen: boolean
  setSettingsOpen: (open: boolean) => void
  toasts: ToastMessage[]
  addToast: (message: string, type?: ToastMessage['type']) => void
  dismissToast: (id: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [selectedGreenhouseId, setSelectedGreenhouseId] = useLocalStorage('agriflow-greenhouse', '')
  const [greenhouses, setGreenhouses] = useState<Greenhouse[]>([])
  const [greenhousesLoading, setGreenhousesLoading] = useState(true)
  const [greenhousesError, setGreenhousesError] = useState<string | null>(null)
  const [recommendations, setRecommendations] = useState<RecommendationPublic[]>([])
  const [recommendationsLoading, setRecommendationsLoading] = useState(false)
  const [recommendationsError, setRecommendationsError] = useState<string | null>(null)
  const [tariffs, setTariffs] = useState<TariffPublic[]>([])
  const [tariffsError, setTariffsError] = useState<string | null>(null)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const refreshGreenhouses = useCallback(async () => {
    setGreenhousesLoading(true)
    setGreenhousesError(null)
    try {
      const items = await listGreenhouses()
      const mapped = await Promise.all(
        items.map(async (item) => {
          const [blocks, measurements] = await Promise.all([
            listBlocks(item.id),
            listMeasurements(item.id, { limit: 200 }),
          ])
          return mapGreenhouse(item, blocks, measurements)
        }),
      )
      setGreenhouses(mapped)
      setSelectedGreenhouseId((current) => {
        if (current && mapped.some((item) => item.id === current)) return current
        return mapped[0]?.id ?? ''
      })
    } catch (error) {
      setGreenhouses([])
      setGreenhousesError(error instanceof ApiError ? error.message : 'Seralar yüklenemedi.')
    } finally {
      setGreenhousesLoading(false)
    }
  }, [setSelectedGreenhouseId])

  const refreshRecommendations = useCallback(async () => {
    if (!selectedGreenhouseId) {
      setRecommendations([])
      return
    }
    setRecommendationsLoading(true)
    setRecommendationsError(null)
    try {
      const items = await listRecommendations(selectedGreenhouseId)
      setRecommendations(items)
      setNotifications(
        items
          .filter((item) => item.status === 'pending')
          .slice(0, 8)
          .map((item) => ({
            id: item.id,
            title: item.title,
            message: item.description,
            time: new Date(item.created_at).toLocaleString('tr-TR'),
            read: false,
            type: item.priority === 'yüksek' ? 'warning' : 'info',
          })),
      )
    } catch (error) {
      setRecommendations([])
      setRecommendationsError(error instanceof ApiError ? error.message : 'Öneriler yüklenemedi.')
    } finally {
      setRecommendationsLoading(false)
    }
  }, [selectedGreenhouseId])

  const refreshTariffs = useCallback(async () => {
    setTariffsError(null)
    try {
      setTariffs(await listTariffs())
    } catch (error) {
      setTariffs([])
      setTariffsError(error instanceof ApiError ? error.message : 'Tarifeler yüklenemedi.')
    }
  }, [])

  useEffect(() => {
    void refreshGreenhouses()
    void refreshTariffs()
  }, [refreshGreenhouses, refreshTariffs])

  useEffect(() => {
    void refreshRecommendations()
  }, [refreshRecommendations])

  const selectedGreenhouse = useMemo(
    () => greenhouses.find((item) => item.id === selectedGreenhouseId) ?? greenhouses[0] ?? null,
    [greenhouses, selectedGreenhouseId],
  )

  const updateRecommendationStatus = useCallback(
    async (id: string, status: RecommendationStatus) => {
      if (!selectedGreenhouseId) return
      const updated = await patchRecommendationStatus(selectedGreenhouseId, id, status)
      setRecommendations((prev) => prev.map((item) => (item.id === id ? updated : item)))
    },
    [selectedGreenhouseId],
  )

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((item) => (item.id === id ? { ...item, read: true } : item)))
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })))
  }, [])

  const addToast = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = `toast-${Date.now()}`
    setToasts((prev) => [...prev.slice(-4), { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id))
    }, 4000)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const value: AppContextValue = {
    selectedGreenhouseId,
    setSelectedGreenhouseId,
    selectedGreenhouse,
    greenhouses,
    greenhousesLoading,
    greenhousesError,
    refreshGreenhouses,
    recommendations,
    recommendationsLoading,
    recommendationsError,
    refreshRecommendations,
    updateRecommendationStatus,
    tariffs,
    tariffsError,
    refreshTariffs,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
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
