import { Card } from '../components/ui/Card'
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
  const { recommendations, updateRecommendationStatus, addToast } = useApp()

  const handleAction = (id: string, status: RecommendationStatus, label: string) => {
    updateRecommendationStatus(id, status)
    addToast(`Öneri ${label}.`, status === 'rejected' ? 'info' : 'success')
  }

  return (
    <div>
      <PageHeader
        title="AI Karar Merkezi"
        description="Enerji, sulama ve iklim önerilerini onaylayın veya iş akışına alın."
      />

      <div className="grid gap-4">
        {recommendations.map((rec) => (
          <Card key={rec.id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span
                  className={cn(
                    'inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium',
                    recommendationStatusColors(rec.status),
                  )}
                >
                  {recommendationStatusLabel(rec.status)}
                </span>
                <h3 className="mt-2 text-lg font-semibold text-text-main">{rec.title}</h3>
                <p className="mt-1 text-sm text-text-secondary">{rec.explanation}</p>
              </div>
              <span className="rounded-lg bg-background px-3 py-1 text-xs font-medium text-text-secondary">
                Öncelik: {rec.priority}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Metric label="Tahmini tasarruf" value={formatCurrencyTL(rec.estimatedSavingsTL)} />
              <Metric label="Verim etkisi" value={`%${rec.yieldImpactPercent}`} />
              <Metric label="Güven skoru" value={`%${rec.confidence}`} />
              <Metric label="Geçerlilik" value={rec.validUntil} />
            </div>

            <div className="mt-4">
              <p className="text-xs font-medium text-text-secondary">Kullanılan sensör girdileri</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {rec.sensorInputs.map((s) => (
                  <span key={s} className="rounded-full bg-background px-3 py-1 text-xs text-text-main">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            {rec.status === 'pending' || rec.status === 'postponed' ? (
              <div className="mt-5 flex flex-wrap gap-2">
                <ActionBtn
                  variant="primary"
                  onClick={() => handleAction(rec.id, 'approved', 'onaylandı')}
                >
                  Onayla
                </ActionBtn>
                <ActionBtn onClick={() => handleAction(rec.id, 'postponed', 'ertelendi')}>Ertele</ActionBtn>
                <ActionBtn onClick={() => addToast('Öneri düzenleme yakında kullanılabilir.', 'info')}>
                  Düzenle
                </ActionBtn>
                <ActionBtn variant="danger" onClick={() => handleAction(rec.id, 'rejected', 'reddedildi')}>
                  Reddet
                </ActionBtn>
              </div>
            ) : rec.status === 'approved' ? (
              <ApprovedActions
                recId={rec.id}
                onApply={(id: string) => handleAction(id, 'applied', 'uygulandı olarak işaretlendi')}
              />
            ) : null}

            <p className="mt-3 text-xs text-text-secondary">Oluşturulma: {rec.createdAt}</p>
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

function ApprovedActions({ recId, onApply }: { recId: string; onApply: (id: string) => void }) {
  return (
    <div className="mt-5">
      <button
        type="button"
        className="min-h-12 rounded-lg border border-primary/30 bg-primary/10 px-4 text-sm font-medium text-primary"
        onClick={() => onApply(recId)}
      >
        Uygulandı olarak işaretle
      </button>
    </div>
  )
}