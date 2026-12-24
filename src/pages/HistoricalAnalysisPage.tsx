import { useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card } from '../components/ui/Card'
import { SampleDataNote } from '../components/ui/SampleDataNote'
import { PageHeader } from '../components/ui/PageHeader'
import { greenhouses, historyClimate, historyEnergy, historyWater } from '../data/mockData'
import { useApp } from '../context/AppContext'
import { recommendationStatusLabel } from '../lib/utils'

export function HistoricalAnalysisPage() {
  const { recommendations } = useApp()
  const [range, setRange] = useState('14')
  const [gh, setGh] = useState(greenhouses[0].id)

  return (
    <div>
      <PageHeader title="Geçmiş Analizler" description="Seçilen sera ve tarih aralığına göre trend analizi">
        <DateFilters range={range} setRange={setRange} gh={gh} setGh={setGh} />
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="İklim geçmişi">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={historyClimate}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
              <XAxis dataKey="tarih" tick={{ fontSize: 10 }} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="sıcaklık" stroke="#167C78" name="Sıcaklık" dot={false} />
              <Line type="monotone" dataKey="nem" stroke="#718078" name="Nem" dot={false} />
            </LineChart>
          </ResponsiveContainer>
          <SampleDataNote className="mt-2" />
        </Card>

        <Card title="Enerji geçmişi">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={historyEnergy}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
              <XAxis dataKey="tarih" tick={{ fontSize: 10 }} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="kWh" stroke="#167C78" name="kWh" dot={false} />
              <Line type="monotone" dataKey="maliyet" stroke="#F59E0B" name="Maliyet" dot={false} />
            </LineChart>
          </ResponsiveContainer>
          <SampleDataNote className="mt-2" />
        </Card>

        <Card title="Su geçmişi" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={historyWater}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
              <XAxis dataKey="tarih" tick={{ fontSize: 10 }} />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="m3" stroke="#167C78" name="m³" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
          <SampleDataNote className="mt-2" />
        </Card>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title="Geçmiş AI önerileri">
          <ul className="space-y-3 text-sm">
            {recommendations.map((r) => (
              <li key={r.id} className="flex justify-between gap-2 border-b border-black/[0.04] pb-2">
                <span className="text-text-main">{r.title}</span>
                <span className="text-text-secondary">{recommendationStatusLabel(r.status)}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Performans karşılaştırması">
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-text-secondary">Ortalama günlük kWh</dt>
              <dd className="font-medium">182</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-secondary">AI kabul oranı</dt>
              <dd className="font-medium">%68</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-text-secondary">Kg başına maliyet değişimi</dt>
              <dd className="font-medium text-emerald-600">-%4,2</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-text-secondary">
            Seçili aralık: son {range} gün · Sera: {greenhouses.find((g) => g.id === gh)?.name}
          </p>
        </Card>
      </div>
    </div>
  )
}

function DateFilters({
  range,
  setRange,
  gh,
  setGh,
}: {
  range: string
  setRange: (v: string) => void
  gh: string
  setGh: (v: string) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <select
        className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm"
        value={range}
        onChange={(e) => setRange(e.target.value)}
        aria-label="Tarih aralığı"
      >
        <option value="7">Son 7 gün</option>
        <option value="14">Son 14 gün</option>
        <option value="30">Son 30 gün</option>
      </select>
      <select
        className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm"
        value={gh}
        onChange={(e) => setGh(e.target.value)}
        aria-label="Sera"
      >
        {greenhouses.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
    </div>
  )
}