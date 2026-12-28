import { apiRequest, toQuery } from './client'
import { translateApiMessage } from './errorMessages'
import type {
  AuthResponse,
  BlockPublic,
  BlockWrite,
  CsvImportResult,
  CsvUploadFile,
  DailySavingsResponse,
  GreenhousePublic,
  GreenhouseWrite,
  MeasurementPublic,
  RecommendationGenerateResult,
  RecommendationPublic,
  RecommendationStatus,
  SavingsSummary,
  SensorType,
  TariffPublic,
  TariffWrite,
  UserPublic,
} from './types'

export function registerUser(payload: {
  full_name: string
  email: string
  password: string
}): Promise<AuthResponse> {
  return apiRequest('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function loginUser(payload: { email: string; password: string }): Promise<AuthResponse> {
  return apiRequest('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function fetchCurrentUser(): Promise<UserPublic> {
  return apiRequest('/api/v1/users/me')
}

export function listGreenhouses(): Promise<GreenhousePublic[]> {
  return apiRequest('/api/v1/greenhouses')
}

export function getGreenhouse(id: string): Promise<GreenhousePublic> {
  return apiRequest(`/api/v1/greenhouses/${id}`)
}

export function createGreenhouse(payload: GreenhouseWrite): Promise<GreenhousePublic> {
  return apiRequest('/api/v1/greenhouses', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateGreenhouse(id: string, payload: Partial<GreenhouseWrite>): Promise<GreenhousePublic> {
  return apiRequest(`/api/v1/greenhouses/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteGreenhouse(id: string): Promise<void> {
  return apiRequest(`/api/v1/greenhouses/${id}`, { method: 'DELETE' })
}

export function listBlocks(greenhouseId: string): Promise<BlockPublic[]> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/blocks`)
}

export function createBlock(greenhouseId: string, payload: BlockWrite): Promise<BlockPublic> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/blocks`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateBlock(
  greenhouseId: string,
  blockId: string,
  payload: Partial<BlockWrite>,
): Promise<BlockPublic> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/blocks/${blockId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteBlock(greenhouseId: string, blockId: string): Promise<void> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/blocks/${blockId}`, {
    method: 'DELETE',
  })
}

export function listMeasurements(
  greenhouseId: string,
  params: {
    sensor_type?: SensorType
    block_id?: string
    start_date?: string
    end_date?: string
    limit?: number
  } = {},
): Promise<MeasurementPublic[]> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/measurements${toQuery(params)}`)
}

export function createMeasurement(
  greenhouseId: string,
  payload: {
    sensor_type: SensorType
    value: string
    unit: string
    recorded_at: string
    block_id?: string | null
  },
): Promise<MeasurementPublic> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/measurements`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function importMeasurementsCsv(greenhouseId: string, file: CsvUploadFile): Promise<CsvImportResult> {
  const body = new FormData()
  if (file.file) {
    const filename = file.name.toLowerCase().endsWith('.csv') ? file.name : 'measurements.csv'
    const payload =
      file.file.type === 'text/csv' ? file.file : new Blob([file.file], { type: 'text/csv' })
    body.append('file', payload, filename)
  } else {
    throw new Error('CSV dosyası okunamadı.')
  }
  const result = await apiRequest<CsvImportResult>(`/api/v1/greenhouses/${greenhouseId}/measurements/import-csv`, {
    method: 'POST',
    body,
  })
  return {
    ...result,
    errors: result.errors.map((item) => ({
      ...item,
      detail: translateApiMessage(item.detail),
    })),
  }
}

export function listTariffs(): Promise<TariffPublic[]> {
  return apiRequest('/api/v1/tariffs')
}

export function createTariff(payload: TariffWrite): Promise<TariffPublic> {
  return apiRequest('/api/v1/tariffs', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateTariff(id: string, payload: Partial<TariffWrite>): Promise<TariffPublic> {
  return apiRequest(`/api/v1/tariffs/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export function deleteTariff(id: string): Promise<void> {
  return apiRequest(`/api/v1/tariffs/${id}`, { method: 'DELETE' })
}

export function getSavingsSummary(
  greenhouseId: string,
  params: { start_date?: string; end_date?: string } = {},
): Promise<SavingsSummary> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/savings/summary${toQuery(params)}`)
}

export function getDailySavings(
  greenhouseId: string,
  params: { start_date?: string; end_date?: string } = {},
): Promise<DailySavingsResponse> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/savings/daily${toQuery(params)}`)
}

export function generateRecommendations(greenhouseId: string): Promise<RecommendationGenerateResult> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/recommendations/generate`, {
    method: 'POST',
  })
}

export function listRecommendations(
  greenhouseId: string,
  params: { status?: string; category?: string; priority?: string } = {},
): Promise<RecommendationPublic[]> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/recommendations${toQuery(params)}`)
}

export function getRecommendation(
  greenhouseId: string,
  recommendationId: string,
): Promise<RecommendationPublic> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/recommendations/${recommendationId}`)
}

export function updateRecommendationStatus(
  greenhouseId: string,
  recommendationId: string,
  status: RecommendationStatus,
): Promise<RecommendationPublic> {
  return apiRequest(`/api/v1/greenhouses/${greenhouseId}/recommendations/${recommendationId}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}
