import AsyncStorage from '@react-native-async-storage/async-storage'
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { ApiError } from '@/api/client'
import {
  listBlocks,
  listGreenhouses,
  listMeasurements,
  listRecommendations,
  listTariffs,
  updateRecommendationStatus as patchRecommendationStatus,
} from '@/api/endpoints'
import { mapGreenhouse, mapRecommendation } from '@/api/mappers'
import type { MeasurementPublic, TariffPublic } from '@/api/types'
import { useAuth } from '@/context/AuthContext'
import type { AIRecommendation, Greenhouse, RecommendationStatus } from '@/types'

const STORAGE_KEY = '@agriflow_selected_greenhouse'

interface AppContextValue {
  greenhouses: Greenhouse[]
  greenhousesLoading: boolean
  greenhousesError: string | null
  refreshGreenhouses: () => Promise<void>
  selectedGreenhouseId: string
  selectedGreenhouse: Greenhouse | null
  setSelectedGreenhouseId: (id: string) => void
  measurements: MeasurementPublic[]
  recommendations: AIRecommendation[]
  recommendationsLoading: boolean
  recommendationsError: string | null
  refreshRecommendations: () => Promise<void>
  updateRecommendationStatus: (id: string, status: RecommendationStatus) => Promise<void>
  tariffs: TariffPublic[]
  tariffsError: string | null
  refreshTariffs: () => Promise<void>
  unreadCount: number
  hydrated: boolean
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [greenhouses, setGreenhouses] = useState<Greenhouse[]>([])
  const [greenhousesLoading, setGreenhousesLoading] = useState(false)
  const [greenhousesError, setGreenhousesError] = useState<string | null>(null)
  const [selectedGreenhouseId, setSelectedGreenhouseIdState] = useState('')
  const [measurements, setMeasurements] = useState<MeasurementPublic[]>([])
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>([])
  const [recommendationsLoading, setRecommendationsLoading] = useState(false)
  const [recommendationsError, setRecommendationsError] = useState<string | null>(null)
  const [tariffs, setTariffs] = useState<TariffPublic[]>([])
  const [tariffsError, setTariffsError] = useState<string | null>(null)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((value) => {
        if (value) setSelectedGreenhouseIdState(value)
      })
      .finally(() => setHydrated(true))
  }, [])

  const setSelectedGreenhouseId = useCallback((id: string) => {
    setSelectedGreenhouseIdState(id)
    AsyncStorage.setItem(STORAGE_KEY, id).catch(() => {})
  }, [])

  const refreshGreenhouses = useCallback(async () => {
    if (!user) {
      setGreenhouses([])
      return
    }
    setGreenhousesLoading(true)
    setGreenhousesError(null)
    try {
      const items = await listGreenhouses()
      const mapped = await Promise.all(
        items.map(async (item) => {
          const [blocks, nextMeasurements] = await Promise.all([
            listBlocks(item.id),
            listMeasurements(item.id, { limit: 200 }),
          ])
          return mapGreenhouse(item, blocks, nextMeasurements)
        }),
      )
      setGreenhouses(mapped)
      setSelectedGreenhouseIdState((current) => {
        if (current && mapped.some((item) => item.id === current)) return current
        return mapped[0]?.id ?? ''
      })
    } catch (error) {
      setGreenhousesError(error instanceof Error ? error.message : 'Seralar yüklenemedi.')
    } finally {
      setGreenhousesLoading(false)
    }
  }, [user])

  const refreshRecommendations = useCallback(async () => {
    if (!user || !selectedGreenhouseId) {
      setRecommendations([])
      return
    }
    setRecommendationsLoading(true)
    setRecommendationsError(null)
    try {
      const items = await listRecommendations(selectedGreenhouseId)
      setRecommendations(items.map(mapRecommendation))
    } catch (error) {
      setRecommendationsError(error instanceof Error ? error.message : 'Öneriler yüklenemedi.')
    } finally {
      setRecommendationsLoading(false)
    }
  }, [selectedGreenhouseId, user])

  const refreshTariffs = useCallback(async () => {
    if (!user) {
      setTariffs([])
      return
    }
    setTariffsError(null)
    try {
      setTariffs(await listTariffs())
    } catch (error) {
      setTariffsError(error instanceof Error ? error.message : 'Tarifeler yüklenemedi.')
    }
  }, [user])

  const updateRecommendationStatus = useCallback(
    async (id: string, status: RecommendationStatus) => {
      const current = recommendations.find((item) => item.id === id)
      if (!current) throw new ApiError(404, 'Öneri bulunamadı.')
      const updated = await patchRecommendationStatus(current.greenhouseId, id, status)
      setRecommendations((prev) => prev.map((item) => (item.id === id ? mapRecommendation(updated) : item)))
    },
    [recommendations],
  )

  useEffect(() => {
    if (!user) {
      setGreenhouses([])
      setMeasurements([])
      setRecommendations([])
      setTariffs([])
      return
    }
    void refreshGreenhouses()
    void refreshTariffs()
  }, [user, refreshGreenhouses, refreshTariffs])

  useEffect(() => {
    if (!user || !selectedGreenhouseId) {
      setMeasurements([])
      setRecommendations([])
      return
    }
    listMeasurements(selectedGreenhouseId, { limit: 200 })
      .then(setMeasurements)
      .catch(() => setMeasurements([]))
    void refreshRecommendations()
  }, [user, selectedGreenhouseId, refreshRecommendations])

  const selectedGreenhouse = useMemo(
    () => greenhouses.find((item) => item.id === selectedGreenhouseId) ?? greenhouses[0] ?? null,
    [greenhouses, selectedGreenhouseId],
  )

  const value = useMemo<AppContextValue>(
    () => ({
      greenhouses,
      greenhousesLoading,
      greenhousesError,
      refreshGreenhouses,
      selectedGreenhouseId,
      selectedGreenhouse,
      setSelectedGreenhouseId,
      measurements,
      recommendations,
      recommendationsLoading,
      recommendationsError,
      refreshRecommendations,
      updateRecommendationStatus,
      tariffs,
      tariffsError,
      refreshTariffs,
      unreadCount: 0,
      hydrated,
    }),
    [
      greenhouses,
      greenhousesLoading,
      greenhousesError,
      refreshGreenhouses,
      selectedGreenhouseId,
      selectedGreenhouse,
      setSelectedGreenhouseId,
      measurements,
      recommendations,
      recommendationsLoading,
      recommendationsError,
      refreshRecommendations,
      updateRecommendationStatus,
      tariffs,
      tariffsError,
      refreshTariffs,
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
