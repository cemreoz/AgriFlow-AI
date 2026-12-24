import { Bot, Sparkles } from 'lucide-react'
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
import { Card } from '../components/ui/Card'
import { MetricCard } from '../components/ui/MetricCard'
import { PageHeader } from '../components/ui/PageHeader'
import { SampleDataNote } from '../components/ui/SampleDataNote'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useApp } from '../context/AppContext'
import {
  climateChartData,
  energyChartData,
  overviewMetrics,
  recentActivity,
  waterChartData,
} from '../data/mockData'
import { formatCurrencyTL } from '../lib/utils'

export function OverviewPage() {
  const { recommendations, selectedGreenhouse } = useApp()
  const topRec = recommendations.find((r) => r.status === 'pending') ?? recommendations[0]

  return (
    <div>
      <PageHeader
        title="Genel Bakış"
        description={`${selectedGreenhouse.name} — günlük iklim, enerji ve maliyet özeti`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <MetricCard label="Sıcaklık" value={overviewMetrics.temperature.value} unit={overviewMetrics.temperature.unit} status={overviewMetrics.temperature.status} trend={overviewMetrics.temperature.trend} iconKey="temperature" />
        <MetricCard label="Bağıl nem" value={overviewMetrics.humidity.value} unit={overviewMetrics.humidity.unit} status={overviewMetrics.humidity.status} trend={overviewMetrics.humidity.trend} iconKey="humidity" />
        <MetricCard label="CO₂" value={overviewMetrics.co2.value} unit={overviewMetrics.co2.unit} status={overviewMetrics.co2.status} trend={overviewMetrics.co2.trend} iconKey="co2" />
        <MetricCard label="VPD" value={overviewMetrics.vpd.value} unit={overviewMetrics.vpd.unit} status={overviewMetrics.vpd.status} trend={overviewMetrics.vpd.trend} iconKey="vpd" />
        <MetricCard label="Günlük tahmini tasarruf" value={overviewMetrics.dailySavings.value} unit={overviewMetrics.dailySavings.unit} status={overviewMetrics.dailySavings.status} trend={overviewMetrics.dailySavings.trend} iconKey="savings" />
        <MetricCard label="Kg başına maliyet" value={overviewMetrics.costPerKg.value} unit={overviewMetrics.costPerKg.unit} status={overviewMetrics.costPerKg.status} trend={overviewMetrics.costPerKg.trend} iconKey="cost" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title="Sera iklimi (24 saat)">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={climateChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
              <XAxis dataKey="hour" tick={{ fontSize: 11 }} interval={3} />
              <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Line yAxisId="left" type="monotone" dataKey="sıcaklık" stroke="#167C78" strokeWidth={2} dot={false} name="Sıcaklık (°C)" />
              <Line yAxisId="right" type="monotone" dataKey="nem" stroke="#718078" strokeWidth={2} dot={false} name="Nem (%)" />
            </LineChart>
          </ResponsiveContainer>
          <SampleDataNote className="mt-2" />
        </Card>

        <Card title="Enerji tüketimi">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={energyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
              <XAxis dataKey="saat" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Area type="monotone" dataKey="kWh" stroke="#167C78" fill="#167C78" fillOpacity={0.15} name="kWh" />
            </AreaChart>
          </ResponsiveContainer>
          <SampleDataNote className="mt-2" />
        </Card>

        <Card title="Su tüketimi (haftalık)">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={waterChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
              <XAxis dataKey="gun" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="m3" fill="#167C78" name="m³" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <SampleDataNote className="mt-2" />
        </Card>

        <Card title="AI öneri özeti">
          <div className="flex gap-3 rounded-lg bg-primary/5 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
              <Sparkles size={20} />
            </div>
            <div>
              <p className="font-medium text-text-main">{topRec.title}</p>
              <p className="mt-1 text-sm text-text-secondary">{topRec.explanation}</p>
              <p className="mt-2 text-sm font-semibold text-primary">
                Tahmini tasarruf: {formatCurrencyTL(topRec.estimatedSavingsTL)}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card title="Son aktiviteler" className="lg:col-span-2">
          <ul className="space-y-3">
            {recentActivity.map((a) => (
              <li key={a.id} className="flex gap-3 border-b border-black/[0.04] pb-3 last:border-0 last:pb-0">
                <span className="text-xs text-text-secondary">{a.time}</span>
                <span className="flex-1 text-sm text-text-main">{a.message}</span>
                {a.type === 'ai' && <Bot size={16} className="text-primary" />}
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Sistem sağlığı">
          <ul className="space-y-3">
            <li className="flex items-center justify-between text-sm">
              <span className="text-text-secondary">Sensörler</span>
              <StatusBadge status="optimal" />
            </li>
            <li className="flex items-center justify-between text-sm">
              <span className="text-text-secondary">Ağ geçidi</span>
              <StatusBadge status="warning" />
            </li>
            <li className="flex items-center justify-between text-sm">
              <span className="text-text-secondary">İklim bilgisayarı</span>
              <span className="text-sm text-text-secondary">Entegrasyon yapılandırılmadı</span>
            </li>
            <li className="flex items-center justify-between text-sm">
              <span className="text-text-secondary">Veri kalitesi</span>
              <span className="font-medium">%96</span>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  )
}