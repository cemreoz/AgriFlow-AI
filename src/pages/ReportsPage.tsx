import { FileUp } from 'lucide-react'
import { useRef, useState } from 'react'
import { importMeasurementsCsv } from '../api/endpoints'
import type { CsvImportResult } from '../api/types'
import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/AsyncState'
import { PageHeader } from '../components/ui/PageHeader'
import { useApp } from '../context/AppContext'

export function ReportsPage() {
  const { addToast, selectedGreenhouse } = useApp()
  const fileRef = useRef<HTMLInputElement>(null)
  const [result, setResult] = useState<CsvImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  const onFile = async (file: File | undefined) => {
    if (!file || !selectedGreenhouse) return
    if (!file.name.endsWith('.csv')) {
      setError('Yalnızca .csv dosyaları kabul edilir.')
      addToast('Geçersiz dosya türü', 'error')
      return
    }
    setUploading(true)
    setError(null)
    try {
      const imported = await importMeasurementsCsv(selectedGreenhouse.id, file)
      setResult(imported)
      addToast(`${imported.imported} satır aktarıldı, ${imported.failed} satır hatalı.`, imported.failed ? 'info' : 'success')
    } catch (err) {
      setResult(null)
      setError(err instanceof Error ? err.message : 'CSV aktarılamadı.')
      addToast('CSV aktarımı başarısız.', 'error')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <PageHeader title="Raporlar" description="CSV ölçüm aktarımı ve rapor özeti" />

      {!selectedGreenhouse && <EmptyState message="CSV aktarımı için sera seçin." />}

      <Card title="CSV içe aktarma" className="mt-2">
        <p className="text-sm text-text-secondary">
          Zorunlu sütunlar: sensor_type, value, unit, recorded_at. İsteğe bağlı: block_id.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        <button
          type="button"
          disabled={!selectedGreenhouse || uploading}
          className="mt-4 flex min-h-12 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white disabled:opacity-60"
          onClick={() => fileRef.current?.click()}
        >
          <FileUp size={18} />
          {uploading ? 'Aktarılıyor…' : 'CSV dosyası seç'}
        </button>
        {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {result && (
          <div className="mt-3 rounded-lg bg-background p-3 text-sm text-text-main">
            <p>Aktarılan satır: {result.imported}</p>
            <p>Hatalı satır: {result.failed}</p>
            {result.errors.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-text-secondary">
                {result.errors.map((item) => (
                  <li key={`${item.row}-${item.detail}`}>Satır {item.row}: {item.detail}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Card>

      <Card title="PDF raporları" className="mt-4">
        <EmptyState message="PDF rapor üretimi için backend endpointi bulunmuyor." />
      </Card>
    </div>
  )
}
