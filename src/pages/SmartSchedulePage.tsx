import { Card } from '../components/ui/Card'
import { EmptyState } from '../components/ui/AsyncState'
import { PageHeader } from '../components/ui/PageHeader'
import { useApp } from '../context/AppContext'
import { cn } from '../lib/utils'

const tariffBg: Record<string, string> = {
  gündüz: 'bg-emerald-100 border-emerald-300 text-emerald-900',
  pik: 'bg-amber-100 border-amber-300 text-amber-900',
  gece: 'bg-red-50 border-red-200 text-red-900',
}

function hourInRange(hour: number, start: number, end: number) {
  if (start === end) return false
  if (start < end) return hour >= start && hour < end
  return hour >= start || hour < end
}

export function SmartSchedulePage() {
  const { tariffs, selectedGreenhouse } = useApp()
  const tariff =
    tariffs.find((item) => item.greenhouse_id === selectedGreenhouse?.id) ??
    tariffs.find((item) => item.greenhouse_id === null) ??
    tariffs[0]

  if (!tariff) {
    return (
      <div>
        <PageHeader title="Akıllı Zaman Çizelgesi" description="Tarife dönemleri gerçek kayıtlardan gösterilir" />
        <EmptyState message="Kayıtlı tarife yok. Enerji ve Maliyet sayfasından tarife ekleyin." />
      </div>
    )
  }

  const hours = Array.from({ length: 24 }, (_, hour) => {
    const period = hourInRange(hour, tariff.peak_start, tariff.peak_end)
      ? 'pik'
      : hourInRange(hour, tariff.day_start, tariff.day_end)
        ? 'gündüz'
        : 'gece'
    const price = period === 'pik' ? tariff.peak_price : period === 'gündüz' ? tariff.day_price : tariff.night_price
    return { hour, label: `${String(hour).padStart(2, '0')}:00`, period, price }
  })

  return (
    <div>
      <PageHeader title="Akıllı Zaman Çizelgesi" description={`${tariff.tariff_name} tarife dönemleri`} />

      <Card title="Tarife dönemleri">
        <div className="flex flex-wrap gap-3 text-sm">
          <span className={cn('rounded-lg border px-3 py-2', tariffBg.gündüz)}>
            Gündüz: {String(tariff.day_start).padStart(2, '0')}:00 – {String(tariff.day_end).padStart(2, '0')}:00 · {tariff.day_price} {tariff.currency}
          </span>
          <span className={cn('rounded-lg border px-3 py-2', tariffBg.pik)}>
            Pik: {String(tariff.peak_start).padStart(2, '0')}:00 – {String(tariff.peak_end).padStart(2, '0')}:00 · {tariff.peak_price} {tariff.currency}
          </span>
          <span className={cn('rounded-lg border px-3 py-2', tariffBg.gece)}>
            Gece: diğer saatler · {tariff.night_price} {tariff.currency}
          </span>
        </div>
      </Card>

      <Card title="Saatlik tarife çizelgesi" className="mt-4">
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-[960px] gap-1">
            {hours.map((item) => (
              <div key={item.hour} className="min-w-[36px] flex-1">
                <div className={cn('rounded-md border px-0.5 py-2 text-center text-[10px] font-medium leading-tight', tariffBg[item.period])}>
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-3 text-xs text-text-secondary">
          Isıtma, havalandırma ve sulama planı için backend’de ayrı bir çizelge API’si yoktur. Bu ekran yalnızca gerçek tarife saatlerini gösterir.
        </p>
      </Card>
    </div>
  )
}
