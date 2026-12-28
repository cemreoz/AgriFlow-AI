import { useEffect, useState } from 'react'
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { getDailySavings, listMeasurements } from '../api/endpoints'
import { toNumber } from '../api/mappers'
import type { DailySavingsResponse, MeasurementPublic } from '../api/types'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/AsyncState'
import { PageHeader } from '../components/ui/PageHeader'
import { useApp } from '../context/AppContext'
import { recommendationStatusLabel } from '../lib/utils'

export function HistoricalAnalysisPage() {
  const { recommendations, greenhouses, selectedGreenhouseId, setSelectedGreenhouseId } = useApp()
  const [range, setRange] = useState('14')
  const [measurements, setMeasurements] = useState<MeasurementPublic[]>([])
  const [daily, setDaily] = useState<DailySavingsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!selectedGreenhouseId) return
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - Number(range))
    setLoading(true)
    setError(null)
    Promise.all([
      listMeasurements(selectedGreenhouseId, {
        start_date: start.toISOString(),
        end_date: end.toISOString(),
        limit: 1000,
      }),
      getDailySavings(selectedGreenhouseId, {
        start_date: start.toISOString(),
        end_date: end.toISOString(),
      }),
    ])
      .then(([items, dailyRows]) => {
        setMeasurements(items)
        setDaily(dailyRows)
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Geçmiş veriler yüklenemedi.'))
      .finally(() => setLoading(false))
  }, [range, selectedGreenhouseId])

  const climate = measurements
    .filter((item) => item.sensor_type === 'temperature' || item.sensor_type === 'humidity')
    .reduce<Record<string, { tarih: string; sıcaklık?: number; nem?: number }>>((acc, item) => {
      const tarih = new Date(item.recorded_at).toLocaleDateString('tr-TR')
      acc[tarih] ??= { tarih }
      if (item.sensor_type === 'temperature') acc[tarih].sıcaklık = toNumber(item.value) ?? undefined
      if (item.sensor_type === 'humidity') acc[tarih].nem = toNumber(item.value) ?? undefined
      return acc
    }, {})

  return (
    <div>
      <PageHeader title="Geçmiş Analizler" description="Seçilen sera ve tarih aralığına göre gerçek ölçümler">
        <div className="flex flex-wrap gap-2">
          <select className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm" value={range} onChange={(e) => setRange(e.target.value)}>
            <option value="7">Son 7 gün</option>
            <option value="14">Son 14 gün</option>
            <option value="30">Son 30 gün</option>
          </select>
          <select className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm" value={selectedGreenhouseId} onChange={(e) => setSelectedGreenhouseId(e.target.value)}>
            {greenhouses.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </div>
      </PageHeader>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} />}
      {!selectedGreenhouseId && <EmptyState message="Analiz için sera seçin." />}

      {!loading && !error && selectedGreenhouseId && (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="İklim geçmişi">
              {Object.keys(climate).length === 0 ? (
                <EmptyState message="İklim ölçümü yok." />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={Object.values(climate)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
                    <XAxis dataKey="tarih" tick={{ fontSize: 10 }} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="sıcaklık" stroke="#167C78" name="Sıcaklık" dot={false} />
                    <Line type="monotone" dataKey="nem" stroke="#718078" name="Nem" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Card>

            <Card title="Enerji geçmişi">
              {!daily || daily.days.length === 0 ? (
                <EmptyState message="Enerji ölçümü yok." />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <LineChart data={daily.days.map((row) => ({
                    tarih: row.date,
                    kWh: toNumber(row.energy_consumption_kwh) ?? 0,
                    maliyet: toNumber(row.energy_cost) ?? 0,
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
                    <XAxis dataKey="tarih" tick={{ fontSize: 10 }} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="kWh" stroke="#167C78" name="kWh" dot={false} />
                    <Line type="monotone" dataKey="maliyet" stroke="#F59E0B" name="Maliyet" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Card>

            <Card title="Su geçmişi" className="lg:col-span-2">
              {!daily || daily.days.length === 0 ? (
                <EmptyState message="Su ölçümü yok." />
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={daily.days.map((row) => ({ tarih: row.date, m3: toNumber(row.water_consumption_m3) ?? 0 }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
                    <XAxis dataKey="tarih" tick={{ fontSize: 10 }} />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="m3" stroke="#167C78" name="m³" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Card>
          </div>

          <Card title="Geçmiş öneriler" className="mt-6">
            {recommendations.length === 0 ? (
              <EmptyState message="Öneri kaydı yok." />
            ) : (
              <ul className="space-y-3 text-sm">
                {recommendations.map((item) => (
                  <li key={item.id} className="flex justify-between gap-2 border-b border-black/[0.04] pb-2">
                    <span className="text-text-main">{item.title}</span>
                    <span className="text-text-secondary">{recommendationStatusLabel(item.status)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  )
}
