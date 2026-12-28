import { useRouter } from 'expo-router'
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import { hydrateToken, setToken, setUnauthorizedHandler, shouldEndSession } from '@/api/client'
import { fetchCurrentUser, loginUser, registerUser } from '@/api/endpoints'
import type { UserPublic } from '@/api/types'

interface AuthContextValue {
  user: UserPublic | null
  loading: boolean
  restoreError: string | null
  retryRestore: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  register: (fullName: string, email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [user, setUser] = useState<UserPublic | null>(null)
  const [loading, setLoading] = useState(true)
  const [restoreError, setRestoreError] = useState<string | null>(null)

  const logout = useCallback(async () => {
    await setToken(null)
    setUser(null)
    setRestoreError(null)
    router.replace('/login' as never)
  }, [router])

  const restoreSession = useCallback(async () => {
    setLoading(true)
    setRestoreError(null)
    try {
      const token = await hydrateToken()
      if (!token) {
        setUser(null)
        return
      }
      const current = await fetchCurrentUser()
      setUser(current)
    } catch (error: unknown) {
      setUser(null)
      if (!shouldEndSession(error)) {
        setRestoreError(error instanceof Error ? error.message : 'Oturum geri yüklenemedi.')
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null)
      setRestoreError(null)
      router.replace('/login' as never)
    })
    return () => setUnauthorizedHandler(null)
  }, [router])

  useEffect(() => {
    void restoreSession()
  }, [restoreSession])

  const login = useCallback(async (email: string, password: string) => {
    const result = await loginUser({ email, password })
    await setToken(result.access_token)
    setUser(result.user)
  }, [])

  const register = useCallback(async (fullName: string, email: string, password: string) => {
    const result = await registerUser({ full_name: fullName, email, password })
    await setToken(result.access_token)
    setUser(result.user)
  }, [])

  const value = useMemo(
    () => ({ user, loading, restoreError, retryRestore: restoreSession, login, register, logout }),
    [user, loading, restoreError, restoreSession, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
