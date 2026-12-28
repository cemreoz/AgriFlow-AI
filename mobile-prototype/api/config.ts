let configuredBaseUrl: string | null = null

export class ConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ConfigError'
  }
}

export function configureApiClient(options: { baseUrl?: string }): void {
  configuredBaseUrl = options.baseUrl ?? null
}

export function getApiBaseUrl(): string {
  const base = configuredBaseUrl ?? process.env.EXPO_PUBLIC_API_BASE_URL
  if (!base) {
    throw new ConfigError('API adresi yapılandırılmamış. EXPO_PUBLIC_API_BASE_URL değerini ayarlayın.')
  }
  return base.replace(/\/$/, '')
}
