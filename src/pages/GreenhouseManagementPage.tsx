import { MapPin, Ruler } from 'lucide-react'
import { useState } from 'react'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { SampleDataNote } from '../components/ui/SampleDataNote'
import { StatusBadge } from '../components/ui/StatusBadge'
import { greenhouses } from '../data/mockData'
import { formatNumberTR } from '../lib/utils'
import { useApp } from '../context/AppContext'

export function GreenhouseManagementPage() {
  const { selectedGreenhouseId } = useApp()
  const [detailId, setDetailId] = useState(selectedGreenhouseId)
  const detail = greenhouses.find((g) => g.id === detailId) ?? greenhouses[0]

  return (
    <div>
      <PageHeader title="Sera Yönetimi" description="Sera ve blok düzeyinde iklim ve sulama özeti" />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {greenhouses.map((gh) => (
          <button
            key={gh.id}
            type="button"
            onClick={() => setDetailId(gh.id)}
            className={`rounded-xl border bg-card p-5 text-left shadow-card transition ring-2 ring-transparent hover:ring-primary/20 ${
              detailId === gh.id ? 'border-primary/40 ring-primary/30' : 'border-black/[0.04]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold text-text-main">{gh.name}</h3>
              <StatusBadge status={gh.health} />
            </div>
            <p className="mt-2 flex items-center gap-1 text-sm text-text-secondary">
              <MapPin size={14} /> {gh.location}
            </p>
            <p className="mt-1 flex items-center gap-1 text-sm text-text-secondary">
              <Ruler size={14} /> {formatNumberTR(gh.areaM2)} m²
            </p>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div>
                <dt className="text-text-secondary">Ürün</dt>
                <dd className="font-medium">{gh.crop}</dd>
              </div>
              <div>
                <dt className="text-text-secondary">Büyüme aşaması</dt>
                <dd className="font-medium">{gh.growthStage}</dd>
              </div>
              <div>
                <dt className="text-text-secondary">Sıcaklık</dt>
                <dd className="font-medium">{gh.temperature}°C</dd>
              </div>
              <div>
                <dt className="text-text-secondary">Nem</dt>
                <dd className="font-medium">%{gh.humidity}</dd>
              </div>
            </dl>
          </button>
        ))}
      </div>

      <Card title={`Detay: ${detail.name}`} className="mt-6">
        <SampleDataNote className="mb-3" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-black/10 text-left text-text-secondary">
                <th className="pb-3 pr-4 font-medium">Blok</th>
                <th className="pb-3 pr-4 font-medium">Alan</th>
                <th className="pb-3 pr-4 font-medium">Toprak nemi</th>
                <th className="pb-3 pr-4 font-medium">Son sulama</th>
                <th className="pb-3 font-medium">Durum</th>
              </tr>
            </thead>
            <tbody>
              {detail.blocks.map((b) => (
                <tr key={b.id} className="border-b border-black/[0.04]">
                  <td className="py-3 pr-4 font-medium">{b.name}</td>
                  <td className="py-3 pr-4">{formatNumberTR(b.areaM2)} m²</td>
                  <td className="py-3 pr-4">%{b.moisture}</td>
                  <td className="py-3 pr-4">{b.lastIrrigation}</td>
                  <td className="py-3">
                    <StatusBadge status={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}