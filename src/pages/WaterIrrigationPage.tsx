import { useEffect, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getDailySavings, getSavingsSummary } from '../api/endpoints'
import { toNumber } from '../api/mappers'
import type { DailySavingsResponse, SavingsSummary } from '../api/types'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/AsyncState'
import { MetricCard } from '../components/ui/MetricCard'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useApp } from '../context/AppContext'

export function WaterIrrigationPage() {
  const { selectedGreenhouse, recommendations } = useApp()
  const [summary, setSummary] = useState<SavingsSummary | null>(null)
  const [daily, setDaily] = useState<DailySavingsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const waterRec = recommendations.find((item) => item.category === 'irrigation')

  useEffect(() => {
    if (!selectedGreenhouse) return
    setLoading(true)
    setError(null)
    Promise.all([getSavingsSummary(selectedGreenhouse.id), getDailySavings(selectedGreenhouse.id)])
      .then(([nextSummary, nextDaily]) => {
        setSummary(nextSummary)
        setDaily(nextDaily)
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Su verileri yüklenemedi.'))
      .finally(() => setLoading(false))
  }, [selectedGreenhouse])

  if (!selectedGreenhouse) return <EmptyState message="Su verisi için sera seçin." />
  if (loading) return <LoadingState />
  if (error) return <ErrorState message={error} />

  return (
    <div>
      <PageHeader title="Su ve Sulama" description={`${selectedGreenhouse.name} — ölçülen su tüketimi`} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Su tüketimi" value={toNumber(summary?.water_consumption_m3) ?? 0} unit="m³" status="normal" trend={0} showTrend={false} iconKey="humidity" />
        <MetricCard
          label="Su maliyeti"
          value={summary?.water_cost == null ? 'Hesaplanamadı' : (toNumber(summary.water_cost) ?? '—')}
          unit={summary?.water_cost == null ? '' : (summary.energy_currency ?? '')}
          status="warning"
          trend={0}
          showTrend={false}
          iconKey="humidity"
        />
        <MetricCard label="Blok sayısı" value={selectedGreenhouse.blocks.length} unit="" status="normal" trend={0} showTrend={false} iconKey="humidity" />
        <MetricCard label="Veri kaynağı" value={summary?.data_source ?? 'none'} unit="" status="normal" trend={0} showTrend={false} iconKey="humidity" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title="Günlük su tüketimi">
          {!daily || daily.days.length === 0 ? (
            <EmptyState message="Su ölçümü yok." />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={daily.days.map((row) => ({ tarih: row.date, m3: toNumber(row.water_consumption_m3) ?? 0 }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
                <XAxis dataKey="tarih" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="m3" fill="#167C78" name="m³" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title="Sulama önerisi">
          {waterRec ? (
            <div className="rounded-lg bg-primary/5 p-4">
              <p className="font-medium text-text-main">{waterRec.title}</p>
              <p className="mt-2 text-sm text-text-secondary">{waterRec.description}</p>
            </div>
          ) : (
            <EmptyState message="Sulama önerisi yok." />
          )}
        </Card>
      </div>

      <Card title="Blok sulama özeti" className="mt-4">
        {selectedGreenhouse.blocks.length === 0 ? (
          <EmptyState message="Blok kaydı yok." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {selectedGreenhouse.blocks.map((block) => (
              <div key={block.id} className="rounded-lg border border-black/[0.06] p-4">
                <p className="font-medium">{block.name}</p>
                <p className="mt-1 text-sm text-text-secondary">
                  Nem: {block.moisture ? `%${block.moisture}` : 'Ölçüm yok'}
                </p>
                <p className="text-sm text-text-secondary">Son: {block.lastIrrigation}</p>
                <div className="mt-2">
                  <StatusBadge status={block.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
