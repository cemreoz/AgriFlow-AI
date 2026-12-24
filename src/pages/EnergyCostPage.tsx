import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card } from '../components/ui/Card'
import { SampleDataNote } from '../components/ui/SampleDataNote'
import { MetricCard } from '../components/ui/MetricCard'
import { PageHeader } from '../components/ui/PageHeader'
import { energyChartData, energySummary } from '../data/mockData'
import { formatCurrencyTL, formatNumberTR } from '../lib/utils'

const compareData = [
  { name: 'Mevcut plan', kWh: energySummary.planKwh, maliyet: energySummary.planCost },
  { name: 'AI optimize', kWh: energySummary.aiKwh, maliyet: energySummary.aiCost },
]

const breakdown = [
  { kalem: 'Isıtma', pay: 52 },
  { kalem: 'Aydınlatma', pay: 18 },
  { kalem: 'Havalandırma', pay: 15 },
  { kalem: 'Sulama pompası', pay: 10 },
  { kalem: 'Diğer', pay: 5 },
]

export function EnergyCostPage() {
  return (
    <div>
      <PageHeader title="Enerji ve Maliyet" description="Günlük tüketim, maliyet ve tarife karşılaştırması" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Günlük enerji" value={energySummary.dailyKwh} unit="kWh" status="normal" trend={-3.2} iconKey="co2" />
        <MetricCard label="Elektrik maliyeti" value={energySummary.dailyCostTL} unit="TL" status="warning" trend={2.1} iconKey="savings" />
        <MetricCard label="Tahmini tasarruf" value={energySummary.estimatedSavingsTL} unit="TL" status="optimal" trend={8.5} iconKey="savings" />
        <MetricCard label="Üretim maliyeti" value={energySummary.costPerKg} unit="TL/kg" status="normal" trend={-0.4} iconKey="cost" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title="Saatlik tüketim">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={energyChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
              <XAxis dataKey="saat" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="kWh" fill="#167C78" name="kWh" radius={[4, 4, 0, 0]} />
              <Bar dataKey="maliyet" fill="#F59E0B" name="Maliyet (TL)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <SampleDataNote className="mt-2" />
        </Card>

        <Card title="Mevcut plan vs AI optimize plan">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={compareData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="kWh" fill="#718078" name="kWh" />
              <Bar dataKey="maliyet" fill="#167C78" name="Maliyet (TL)" />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-3 text-sm text-text-secondary">
            Fark: {formatNumberTR(energySummary.planKwh - energySummary.aiKwh)} kWh ·{' '}
            {formatCurrencyTL(energySummary.planCost - energySummary.aiCost)}
          </p>
          <SampleDataNote className="mt-2" />
        </Card>
      </div>

      <Card title="Maliyet dağılımı" className="mt-4">
        <div className="space-y-3">
          {breakdown.map((b) => (
            <div key={b.kalem}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{b.kalem}</span>
                <span className="font-medium">%{b.pay}</span>
              </div>
              <div className="h-2 rounded-full bg-background">
                <div className="h-2 rounded-full bg-primary" style={{ width: `${b.pay}%` }} />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}