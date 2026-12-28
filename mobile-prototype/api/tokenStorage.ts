const TOKEN_KEY = 'agriflow-token'

export interface TokenStorage {
  getItem: (key: string) => Promise<string | null>
  setItem: (key: string, value: string) => Promise<void>
  removeItem: (key: string) => Promise<void>
}

let configuredStorage: TokenStorage | null = null
let cachedToken: string | null = null
let hydrated = false

export function configureTokenStorage(storage: TokenStorage | null): void {
  configuredStorage = storage
  hydrated = false
  cachedToken = null
}

async function resolveStorage(): Promise<TokenStorage> {
  if (configuredStorage) return configuredStorage

  const { Platform } = await import('react-native')
  if (Platform.OS !== 'web') {
    const SecureStore = await import('expo-secure-store')
    const available = await SecureStore.isAvailableAsync()
    if (available) {
      return {
        getItem: (key) => SecureStore.getItemAsync(key),
        setItem: (key, value) => SecureStore.setItemAsync(key, value),
        removeItem: (key) => SecureStore.deleteItemAsync(key),
      }
    }
  }

  const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default
  return {
    getItem: (key) => AsyncStorage.getItem(key),
    setItem: (key, value) => AsyncStorage.setItem(key, value),
    removeItem: (key) => AsyncStorage.removeItem(key),
  }
}

export async function hydrateToken(): Promise<string | null> {
  const storage = await resolveStorage()
  cachedToken = await storage.getItem(TOKEN_KEY)
  hydrated = true
  return cachedToken
}

export function getToken(): string | null {
  return cachedToken
}

export async function setToken(token: string | null): Promise<void> {
  const storage = await resolveStorage()
  cachedToken = token
  hydrated = true
  if (token) await storage.setItem(TOKEN_KEY, token)
  else await storage.removeItem(TOKEN_KEY)
}

export async function clearToken(): Promise<void> {
  await setToken(null)
}

export function isTokenHydrated(): boolean {
  return hydrated
}
