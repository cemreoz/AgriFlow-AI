import { useEffect, useState } from 'react'
import { listMeasurements } from '../api/endpoints'
import { toNumber } from '../api/mappers'
import type { MeasurementPublic, SensorType } from '../api/types'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/AsyncState'
import { PageHeader } from '../components/ui/PageHeader'
import { useApp } from '../context/AppContext'

const SENSOR_LABELS: Record<SensorType, string> = {
  temperature: 'Sıcaklık',
  humidity: 'Bağıl nem',
  co2: 'CO₂',
  soil_moisture: 'Toprak nemi',
  vpd: 'VPD',
  energy_kwh: 'Enerji',
  water_m3: 'Su',
}

export function SensorStatusPage() {
  const { selectedGreenhouse } = useApp()
  const [sensorType, setSensorType] = useState<SensorType | ''>('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [measurements, setMeasurements] = useState<MeasurementPublic[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!selectedGreenhouse) return
    setLoading(true)
    setError(null)
    listMeasurements(selectedGreenhouse.id, {
      sensor_type: sensorType || undefined,
      start_date: startDate ? new Date(`${startDate}T00:00:00`).toISOString() : undefined,
      end_date: endDate ? new Date(`${endDate}T23:59:59`).toISOString() : undefined,
      limit: 200,
    })
      .then(setMeasurements)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Ölçümler yüklenemedi.'))
      .finally(() => setLoading(false))
  }, [selectedGreenhouse, sensorType, startDate, endDate])

  if (!selectedGreenhouse) return <EmptyState message="Sensör verisi için sera seçin." />

  const latestByType = Object.keys(SENSOR_LABELS).map((type) => {
    const latest = measurements
      .filter((item) => item.sensor_type === type)
      .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime())[0]
    return { type: type as SensorType, latest }
  })

  return (
    <div>
      <PageHeader title="Sensör ve Sistem Durumu" description="Gerçek ölçüm kayıtları">
        <div className="flex flex-wrap gap-2">
          <select
            className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm"
            value={sensorType}
            onChange={(e) => setSensorType(e.target.value as SensorType | '')}
          >
            <option value="">Tüm sensörler</option>
            {Object.entries(SENSOR_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <input
            type="date"
            className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Başlangıç tarihi"
          />
          <input
            type="date"
            className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="Bitiş tarihi"
          />
        </div>
      </PageHeader>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} />}
      {!loading && !error && measurements.length === 0 && <EmptyState message="Ölçüm kaydı yok." />}

      {!loading && !error && measurements.length > 0 && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {latestByType.filter((item) => item.latest).map(({ type, latest }) => (
              <Card key={type}>
                <h3 className="font-semibold">{SENSOR_LABELS[type]}</h3>
                <p className="mt-3 text-2xl font-semibold text-text-main">
                  {toNumber(latest!.value)}
                  <span className="text-base font-normal text-text-secondary"> {latest!.unit}</span>
                </p>
                <p className="mt-2 text-sm text-text-secondary">Kaynak: {latest!.source}</p>
                <p className="text-xs text-text-secondary">Son güncelleme: {new Date(latest!.recorded_at).toLocaleString('tr-TR')}</p>
              </Card>
            ))}
          </div>

          <Card title="Ölçüm kayıtları" className="mt-6">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b text-left text-text-secondary">
                    <th className="pb-3 font-medium">Tür</th>
                    <th className="pb-3 font-medium">Değer</th>
                    <th className="pb-3 font-medium">Kaynak</th>
                    <th className="pb-3 font-medium">Zaman</th>
                  </tr>
                </thead>
                <tbody>
                  {measurements.map((item) => (
                    <tr key={item.id} className="border-b border-black/[0.04]">
                      <td className="py-3">{SENSOR_LABELS[item.sensor_type]}</td>
                      <td className="py-3">{toNumber(item.value)} {item.unit}</td>
                      <td className="py-3">{item.source}</td>
                      <td className="py-3">{new Date(item.recorded_at).toLocaleString('tr-TR')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
