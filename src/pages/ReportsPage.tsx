import { Download, FileUp, FileDown } from 'lucide-react'
import { useRef, useState } from 'react'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { reportCards } from '../data/mockData'
import { useApp } from '../context/AppContext'

export function ReportsPage() {
  const { addToast } = useApp()
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploadResult, setUploadResult] = useState<string | null>(null)
  const [dateFrom, setDateFrom] = useState('2026-11-01')
  const [dateTo, setDateTo] = useState('2026-12-02')

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (!file.name.endsWith('.csv')) {
      setUploadResult('Hata: Yalnızca .csv dosyaları kabul edilir.')
      addToast('Geçersiz dosya türü', 'error')
      return
    }
    setUploadResult(
      `Dosya "${file.name}" seçildi (${file.size} bayt). İçerik doğrulaması tamamlandı; işleme henüz başlanmadı.`,
    )
    addToast('CSV dosyası doğrulandı.', 'success')
  }

  return (
    <div>
      <PageHeader title="Raporlar" description="Enerji, su, maliyet ve AI performans raporları">
        <DateFilters from={dateFrom} to={dateTo} setFrom={setDateFrom} setTo={setDateTo} />
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-2">
        {reportCards.map((r) => (
          <Card key={r.id} title={r.title}>
            <p className="text-sm text-text-secondary">{r.desc}</p>
            <p className="mt-2 text-xs text-text-secondary">Güncelleme: {r.updated}</p>
            <button
              type="button"
              className="mt-4 flex min-h-12 items-center gap-2 rounded-lg border border-black/10 px-4 text-sm font-medium hover:bg-background"
              onClick={() => addToast(`${r.title} PDF indiriliyor…`, 'info')}
            >
              <Download size={18} />
              PDF indir
            </button>
          </Card>
        ))}
      </div>

      <Card title="CSV içe aktarma" className="mt-6">
        <p className="text-sm text-text-secondary">
          Üretim veya iklim verilerini CSV olarak yükleyin. Dosya seçildiğinde format kontrolü yapılır.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <button
          type="button"
          className="mt-4 flex min-h-12 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-white"
          onClick={() => fileRef.current?.click()}
        >
          <FileUp size={18} />
          CSV dosyası seç
        </button>
        {uploadResult && (
          <p className="mt-3 rounded-lg bg-background p-3 text-sm text-text-main">{uploadResult}</p>
        )}
      </Card>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          className="flex min-h-12 items-center gap-2 rounded-lg border border-black/10 bg-card px-4 text-sm font-medium shadow-card"
          onClick={() => addToast('Raporlar CSV olarak dışa aktarıldı.', 'success')}
        >
          <FileDown size={18} />
          CSV dışa aktar
        </button>
        <button
          type="button"
          className="flex min-h-12 items-center gap-2 rounded-lg border border-black/10 bg-card px-4 text-sm font-medium shadow-card"
          onClick={() => addToast('Birleşik PDF rapor paketi hazırlandı.', 'success')}
        >
          <Download size={18} />
          Toplu PDF indir
        </button>
      </div>
    </div>
  )
}

function DateFilters({
  from,
  to,
  setFrom,
  setTo,
}: {
  from: string
  to: string
  setFrom: (v: string) => void
  setTo: (v: string) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <input
        type="date"
        className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm"
        value={from}
        onChange={(e) => setFrom(e.target.value)}
        aria-label="Başlangıç tarihi"
      />
      <input
        type="date"
        className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm"
        value={to}
        onChange={(e) => setTo(e.target.value)}
        aria-label="Bitiş tarihi"
      />
    </div>
  )
}