import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card } from '../components/ui/Card'
import { SampleDataNote } from '../components/ui/SampleDataNote'
import { MetricCard } from '../components/ui/MetricCard'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useApp } from '../context/AppContext'
import { waterChartData, waterSummary } from '../data/mockData'
import type { GreenhouseBlock } from '../types'

const schedule = [
  { zaman: '06:00', blok: 'Tüm bloklar', süre: '12 dk', durum: 'optimal' as const },
  { zaman: '12:00', blok: 'Blok 1–3', süre: '10 dk', durum: 'normal' as const },
  { zaman: '18:00', blok: 'Blok 4–5', süre: '11 dk', durum: 'normal' as const },
  { zaman: '22:30', blok: 'Blok 3 (AI)', süre: '8 dk', durum: 'warning' as const },
]

export function WaterIrrigationPage() {
  const { selectedGreenhouse, recommendations } = useApp()
  const waterRec = recommendations.find((r) => r.id === 'rec-1')

  return (
    <div>
      <PageHeader title="Su ve Sulama" description={`${selectedGreenhouse.name} — sulama ve su tüketim özeti`} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Günlük su" value={waterSummary.dailyM3} unit="m³" status="normal" trend={-2.5} iconKey="humidity" />
        <MetricCard label="Su tasarrufu" value={waterSummary.savingsM3} unit="m³" status="optimal" trend={waterSummary.savingsPercent} iconKey="humidity" />
        <MetricCard label="Sulama durumu" value="Aktif" unit="" status="optimal" trend={0} iconKey="humidity" />
        <MetricCard label="Sonraki sulama" value={waterSummary.nextIrrigation} unit="" status="normal" trend={0} iconKey="humidity" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title="Haftalık su tüketimi">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={waterChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
              <XAxis dataKey="gun" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="m3" fill="#167C78" name="m³" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <SampleDataNote className="mt-2" />
        </Card>

        <Card title="AI sulama önerisi">
          {waterRec && (
            <div className="rounded-lg bg-primary/5 p-4">
              <p className="font-medium text-text-main">{waterRec.title}</p>
              <p className="mt-2 text-sm text-text-secondary">{waterRec.explanation}</p>
              <p className="mt-3 text-xs text-text-secondary">Güven skoru: %{waterRec.confidence}</p>
            </div>
          )}
        </Card>
      </div>

      <Card title="Sulama çizelgesi" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b text-left text-text-secondary">
                <th className="pb-3 font-medium">Zaman</th>
                <th className="pb-3 font-medium">Blok</th>
                <th className="pb-3 font-medium">Süre</th>
                <th className="pb-3 font-medium">Durum</th>
              </tr>
            </thead>
            <tbody>
              {schedule.map((row) => (
                <tr key={row.zaman + row.blok} className="border-b border-black/[0.04]">
                  <td className="py-3 font-medium">{row.zaman}</td>
                  <td className="py-3">{row.blok}</td>
                  <td className="py-3">{row.süre}</td>
                  <td className="py-3">
                    <StatusBadge status={row.durum} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Blok sulama özeti" className="mt-4">
        <BlockGrid blocks={selectedGreenhouse.blocks} />
      </Card>
    </div>
  )
}

function BlockGrid({ blocks }: { blocks: GreenhouseBlock[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {blocks.map((b) => (
        <div key={b.id} className="rounded-lg border border-black/[0.06] p-4">
          <p className="font-medium">{b.name}</p>
          <p className="mt-1 text-sm text-text-secondary">Nem: %{b.moisture}</p>
          <p className="text-sm text-text-secondary">Son: {b.lastIrrigation}</p>
          <div className="mt-2">
            <StatusBadge status={b.status} />
          </div>
        </div>
      ))}
    </div>
  )
}