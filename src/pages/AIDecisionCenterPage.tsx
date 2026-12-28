import { useState } from 'react'
import { generateRecommendations } from '../api/endpoints'
import { toNumber } from '../api/mappers'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/AsyncState'
import { PageHeader } from '../components/ui/PageHeader'
import { useApp } from '../context/AppContext'
import {
  cn,
  formatCurrencyTL,
  recommendationStatusColors,
  recommendationStatusLabel,
} from '../lib/utils'
import type { RecommendationStatus } from '../types'

export function AIDecisionCenterPage() {
  const {
    recommendations,
    recommendationsLoading,
    recommendationsError,
    updateRecommendationStatus,
    refreshRecommendations,
    selectedGreenhouse,
    addToast,
  } = useApp()
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [generating, setGenerating] = useState(false)

  const visible = recommendations.filter((item) => {
    if (statusFilter && item.status !== statusFilter) return false
    if (categoryFilter && item.category !== categoryFilter) return false
    return true
  })

  const handleAction = async (id: string, status: RecommendationStatus, label: string) => {
    try {
      await updateRecommendationStatus(id, status)
      addToast(`Öneri ${label}.`, status === 'rejected' ? 'info' : 'success')
    } catch (error) {
      addToast(error instanceof Error ? error.message : 'Durum güncellenemedi.', 'error')
    }
  }

  const onGenerate = async () => {
    if (!selectedGreenhouse) return
    setGenerating(true)
    try {
      const result = await generateRecommendations(selectedGreenhouse.id)
      await refreshRecommendations()
      addToast(`${result.created_count} yeni öneri üretildi, ${result.existing_count} mevcut öneri korundu.`, 'success')
    } catch (error) {
      addToast(error instanceof Error ? error.message : 'Öneriler üretilemedi.', 'error')
    } finally {
      setGenerating(false)
    }
  }

  if (!selectedGreenhouse) return <EmptyState message="Öneri görmek için önce bir sera seçin." />

  return (
    <div>
      <PageHeader
        title="AI Karar Merkezi"
        description="Kural tabanlı önerileri inceleyin. Tasarruf değerleri teorik tahmindir."
      >
        <div className="flex flex-wrap gap-2">
          <select className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">Tüm durumlar</option>
            <option value="pending">Onay bekliyor</option>
            <option value="approved">Onaylandı</option>
            <option value="applied">Uygulandı</option>
            <option value="rejected">Reddedildi</option>
            <option value="postponed">Ertelendi</option>
            <option value="expired">Süresi doldu</option>
          </select>
          <select className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">Tüm kategoriler</option>
            <option value="energy">Enerji</option>
            <option value="irrigation">Sulama</option>
            <option value="climate">İklim</option>
            <option value="other">Diğer</option>
          </select>
          <button type="button" onClick={() => void onGenerate()} disabled={generating} className="min-h-12 rounded-lg bg-primary px-4 text-sm font-medium text-white">
            {generating ? 'Üretiliyor…' : 'Öneri üret'}
          </button>
        </div>
      </PageHeader>

      {recommendationsLoading && <LoadingState />}
      {recommendationsError && <ErrorState message={recommendationsError} />}
      {!recommendationsLoading && !recommendationsError && visible.length === 0 && <EmptyState message="Filtrelere uyan öneri yok." />}

      <div className="grid gap-4">
        {visible.map((rec) => (
          <Card key={rec.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className={cn('inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium', recommendationStatusColors(rec.status))}>
                  {recommendationStatusLabel(rec.status)}
                </span>
                <h3 className="mt-2 text-lg font-semibold text-text-main">{rec.title}</h3>
                <p className="mt-1 text-sm text-text-secondary">{rec.description}</p>
                {rec.reason && <p className="mt-2 text-sm text-text-secondary">{rec.reason}</p>}
              </div>
              <span className="rounded-lg bg-background px-3 py-1 text-xs font-medium text-text-secondary">
                Öncelik: {rec.priority}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Metric
                label="Teorik tasarruf tahmini"
                value={
                  toNumber(rec.estimated_savings)
                    ? `${formatCurrencyTL(toNumber(rec.estimated_savings) ?? 0)} (${rec.currency})`
                    : 'Hesaplanamadı'
                }
              />
              <Metric label="Verim etkisi" value={rec.yield_impact_percent != null ? `%${rec.yield_impact_percent}` : 'Yok'} />
              <Metric label="Güven skoru" value={rec.confidence != null ? `%${rec.confidence}` : 'Kural tabanlı'} />
              <Metric label="Geçerlilik" value={rec.valid_until ? new Date(rec.valid_until).toLocaleString('tr-TR') : '—'} />
            </div>

            <div className="mt-4">
              <p className="text-xs font-medium text-text-secondary">Kullanılan sensör girdileri</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {rec.sensor_inputs.map((item) => (
                  <span key={item} className="rounded-full bg-background px-3 py-1 text-xs text-text-main">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            {rec.status === 'pending' || rec.status === 'postponed' ? (
              <div className="mt-5 flex flex-wrap gap-2">
                <ActionBtn variant="primary" onClick={() => void handleAction(rec.id, 'approved', 'onaylandı')}>Onayla</ActionBtn>
                <ActionBtn onClick={() => void handleAction(rec.id, 'postponed', 'ertelendi')}>Ertele</ActionBtn>
                <ActionBtn variant="danger" onClick={() => void handleAction(rec.id, 'rejected', 'reddedildi')}>Reddet</ActionBtn>
              </div>
            ) : rec.status === 'approved' ? (
              <div className="mt-5">
                <button
                  type="button"
                  className="min-h-12 rounded-lg border border-primary/30 bg-primary/10 px-4 text-sm font-medium text-primary"
                  onClick={() => void handleAction(rec.id, 'applied', 'uygulandı olarak işaretlendi')}
                >
                  Uygulandı olarak işaretle
                </button>
              </div>
            ) : null}

            <p className="mt-3 text-xs text-text-secondary">Oluşturulma: {new Date(rec.created_at).toLocaleString('tr-TR')}</p>
          </Card>
        ))}
      </div>
    </div>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-background p-3">
      <p className="text-xs text-text-secondary">{label}</p>
      <p className="mt-1 font-semibold text-text-main">{value}</p>
    </div>
  )
}

function ActionBtn({
  children,
  onClick,
  variant,
}: {
  children: string
  onClick: () => void
  variant?: 'primary' | 'danger'
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'min-h-12 min-w-[88px] rounded-lg px-4 text-sm font-medium',
        variant === 'primary' && 'bg-primary text-white hover:bg-primary-light',
        variant === 'danger' && 'border border-red-200 bg-red-50 text-red-800',
        !variant && 'border border-black/10 bg-card hover:bg-background',
      )}
    >
      {children}
    </button>
  )
}
