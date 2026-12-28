import * as DocumentPicker from 'expo-document-picker'

import type { CsvUploadFile } from './types'

export async function pickCsvFile(): Promise<CsvUploadFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['text/csv', 'text/comma-separated-values', 'application/vnd.ms-excel', 'text/plain'],
    copyToCacheDirectory: true,
    multiple: false,
  })
  if (result.canceled || !result.assets?.[0]) return null
  const asset = result.assets[0]
  const file = asset.file ?? (await readPickedCsvBlob(asset.uri))
  return {
    uri: asset.uri,
    name: asset.name || 'measurements.csv',
    mimeType: asset.mimeType,
    file,
  }
}

async function readPickedCsvBlob(uri: string): Promise<Blob> {
  const response = await fetch(uri)
  if (!response.ok) {
    throw new Error('CSV dosyası okunamadı.')
  }
  const blob = await response.blob()
  return new Blob([blob], { type: 'text/csv' })
}
