import type { ReactNode } from 'react'
import { Cpu, Radio, Server, Wifi } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { SampleDataNote } from '../components/ui/SampleDataNote'
import { StatusBadge } from '../components/ui/StatusBadge'
import { sensors, systemIntegrations } from '../data/mockData'
export function SensorStatusPage() {
  return (
    <div>
      <PageHeader
        title="Sensör ve Sistem Durumu"
        description="Sensör okumaları ve üçüncü taraf sistem entegrasyonlarının özeti."
      />

      <div className="mb-2">
        <SampleDataNote />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sensors.map((s) => (
          <Card key={s.id}>
            <div className="flex items-start justify-between">
              <h3 className="font-semibold">{s.name}</h3>
              <StatusBadge status={s.status} />
            </div>
            <p className="mt-3 text-2xl font-semibold text-text-main">
              {s.value}
              <span className="text-base font-normal text-text-secondary"> {s.unit}</span>
            </p>
            <p className="mt-2 text-sm text-text-secondary">{s.location}</p>
            <div className="mt-3 flex justify-between text-xs text-text-secondary">
              <span>Son güncelleme: {s.lastUpdate}</span>
              <span>Veri kalitesi: %{s.quality}</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-background">
              <div className="h-1.5 rounded-full bg-primary" style={{ width: `${s.quality}%` }} />
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <IntegrationCard
          icon={<Wifi size={22} className="text-primary" />}
          title={systemIntegrations.gateway.name}
          status={systemIntegrations.gateway.statusText}
          detail={systemIntegrations.gateway.detail}
        />
        <IntegrationCard
          icon={<Server size={22} className="text-primary" />}
          title={systemIntegrations.climateComputer.name}
          status={systemIntegrations.climateComputer.statusText}
          detail={systemIntegrations.climateComputer.detail}
        />
        <IntegrationCard
          icon={<Cpu size={22} className="text-primary" />}
          title={systemIntegrations.ridder.name}
          status={systemIntegrations.ridder.statusText}
          detail={systemIntegrations.ridder.detail}
        />
      </div>

      <Card title="Sistem uyarıları" className="mt-6">
        <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
          <Radio className="mt-0.5 text-amber-600" size={20} />
          <div>
            <p className="font-medium text-amber-900">Blok 3 toprak nemi sensörü</p>
            <p className="mt-1 text-amber-800">
              Okuma eşik değerinin altında. Kalibrasyon veya sensör kontrolü önerilir.
            </p>
          </div>
        </div>
      </Card>
    </div>
  )
}

function IntegrationCard({
  icon,
  title,
  status,
  detail,
}: {
  icon: ReactNode
  title: string
  status: string
  detail: string
}) {
  return (
    <div className="rounded-xl border border-black/[0.06] bg-card p-5 shadow-card">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">{icon}</div>
        <div>
          <p className="font-semibold text-text-main">{title}</p>
          <p className="text-sm text-text-secondary">{status}</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-text-secondary">{detail}</p>
    </div>
  )
}