import { useEffect, useState } from 'react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getDailySavings, getSavingsSummary, listMeasurements } from '../api/endpoints'
import { toNumber } from '../api/mappers'
import type { DailySavingsResponse, MeasurementPublic, SavingsSummary } from '../api/types'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/AsyncState'
import { MetricCard } from '../components/ui/MetricCard'
import { PageHeader } from '../components/ui/PageHeader'
import { useApp } from '../context/AppContext'
import { formatCurrencyTL } from '../lib/utils'

export function OverviewPage() {
  const { recommendations, selectedGreenhouse, greenhousesLoading, greenhousesError } = useApp()
  const [measurements, setMeasurements] = useState<MeasurementPublic[]>([])
  const [summary, setSummary] = useState<SavingsSummary | null>(null)
  const [daily, setDaily] = useState<DailySavingsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!selectedGreenhouse) return
    setLoading(true)
    setError(null)
    Promise.all([
      listMeasurements(selectedGreenhouse.id, { limit: 300 }),
      getSavingsSummary(selectedGreenhouse.id),
      getDailySavings(selectedGreenhouse.id),
    ])
      .then(([items, savings, dailyRows]) => {
        setMeasurements(items)
        setSummary(savings)
        setDaily(dailyRows)
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Özet verileri yüklenemedi.')
      })
      .finally(() => setLoading(false))
  }, [selectedGreenhouse])

  if (greenhousesLoading) return <LoadingState />
  if (greenhousesError) return <ErrorState message={greenhousesError} />
  if (!selectedGreenhouse) return <EmptyState message="Henüz sera kaydı yok. Sera Yönetimi’nden sera ekleyin." />

  const latest = (type: MeasurementPublic['sensor_type']) =>
    measurements
      .filter((item) => item.sensor_type === type)
      .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime())[0]

  const climateChart = measurements
    .filter((item) => item.sensor_type === 'temperature' || item.sensor_type === 'humidity')
    .reduce<Record<string, { hour: string; sıcaklık?: number; nem?: number }>>((acc, item) => {
      const hour = new Date(item.recorded_at).toLocaleString('tr-TR', { hour: '2-digit', minute: '2-digit' })
      acc[hour] ??= { hour }
      if (item.sensor_type === 'temperature') acc[hour].sıcaklık = toNumber(item.value) ?? undefined
      if (item.sensor_type === 'humidity') acc[hour].nem = toNumber(item.value) ?? undefined
      return acc
    }, {})

  const topRec = recommendations.find((item) => item.status === 'pending') ?? recommendations[0]
  const temp = latest('temperature')
  const humidity = latest('humidity')
  const co2 = latest('co2')
  const vpd = latest('vpd')

  return (
    <div>
      <PageHeader
        title="Genel Bakış"
        description={`${selectedGreenhouse.name} — iklim, enerji ve maliyet özeti`}
      />

      {loading && <LoadingState />}
      {error && <ErrorState message={error} />}

      {!loading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            <MetricCard label="Sıcaklık" value={temp ? (toNumber(temp.value) ?? '—') : '—'} unit={temp?.unit ?? '°C'} status={selectedGreenhouse.health} trend={0} showTrend={false} iconKey="temperature" />
            <MetricCard label="Bağıl nem" value={humidity ? (toNumber(humidity.value) ?? '—') : '—'} unit={humidity?.unit ?? '%'} status="normal" trend={0} showTrend={false} iconKey="humidity" />
            <MetricCard label="CO₂" value={co2 ? (toNumber(co2.value) ?? '—') : '—'} unit={co2?.unit ?? 'ppm'} status="normal" trend={0} showTrend={false} iconKey="co2" />
            <MetricCard label="VPD" value={vpd ? (toNumber(vpd.value) ?? '—') : '—'} unit={vpd?.unit ?? 'kPa'} status="normal" trend={0} showTrend={false} iconKey="vpd" />
            <MetricCard
              label="Dönem tahmini tasarruf"
              value={summary?.estimated_savings != null ? (toNumber(summary.estimated_savings) ?? 0) : '—'}
              unit={summary?.estimated_savings_currency ?? 'TRY'}
              status="normal"
              trend={0}
              showTrend={false}
              iconKey="savings"
            />
            <MetricCard
              label="Enerji maliyeti"
              value={summary?.energy_cost != null ? (toNumber(summary.energy_cost) ?? '—') : 'Hesaplanamadı'}
              unit={summary?.energy_currency ?? ''}
              status="normal"
              trend={0}
              showTrend={false}
              iconKey="cost"
            />
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <Card title="Sera iklimi">
              {Object.keys(climateChart).length === 0 ? (
                <EmptyState message="İklim ölçümü yok." />
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={Object.values(climateChart)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
                    <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line yAxisId="left" type="monotone" dataKey="sıcaklık" stroke="#167C78" strokeWidth={2} dot={false} name="Sıcaklık" />
                    <Line yAxisId="right" type="monotone" dataKey="nem" stroke="#718078" strokeWidth={2} dot={false} name="Nem" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </Card>

            <Card title="Enerji tüketimi">
              {!daily || daily.days.length === 0 ? (
                <EmptyState message="Enerji ölçümü yok." />
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={daily.days.map((row) => ({ tarih: row.date, kWh: toNumber(row.energy_consumption_kwh) ?? 0 }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
                    <XAxis dataKey="tarih" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="kWh" stroke="#167C78" fill="#167C78" fillOpacity={0.15} name="kWh" />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </Card>

            <Card title="Su tüketimi">
              {!daily || daily.days.length === 0 ? (
                <EmptyState message="Su ölçümü yok." />
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={daily.days.map((row) => ({ tarih: row.date, m3: toNumber(row.water_consumption_m3) ?? 0 }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
                    <XAxis dataKey="tarih" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="m3" fill="#167C78" name="m³" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card>

            <Card title="Öneri özeti">
              {topRec ? (
                <div className="rounded-lg bg-primary/5 p-4">
                  <p className="font-medium text-text-main">{topRec.title}</p>
                  <p className="mt-1 text-sm text-text-secondary">{topRec.description}</p>
                  <p className="mt-2 text-sm font-semibold text-primary">
                    Teorik tasarruf tahmini:{' '}
                    {toNumber(topRec.estimated_savings)
                      ? formatCurrencyTL(toNumber(topRec.estimated_savings) ?? 0)
                      : 'Hesaplanamadı'}
                  </p>
                </div>
              ) : (
                <EmptyState message="Bu sera için öneri yok." />
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
