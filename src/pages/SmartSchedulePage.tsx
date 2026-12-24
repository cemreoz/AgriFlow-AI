import { Card } from '../components/ui/Card'
import { SampleDataNote } from '../components/ui/SampleDataNote'
import { PageHeader } from '../components/ui/PageHeader'
import { useApp } from '../context/AppContext'
import { hourlySchedule } from '../data/mockData'
import { cn } from '../lib/utils'

function tariffForHour(h: number, dayStart: number, dayEnd: number, peakEnd: number) {
  if (h >= dayStart && h < dayEnd) return 'gündüz'
  if (h >= dayEnd && h < peakEnd) return 'pik'
  return 'gece'
}

const tariffBg: Record<string, string> = {
  gündüz: 'bg-emerald-100 border-emerald-300 text-emerald-900',
  pik: 'bg-amber-100 border-amber-300 text-amber-900',
  gece: 'bg-red-50 border-red-200 text-red-900',
}

export function SmartSchedulePage() {
  const { tariffSettings } = useApp()
  const { dayStart, dayEnd, peakEnd } = tariffSettings

  const schedule = hourlySchedule.map((row) => ({
    ...row,
    tariff: tariffForHour(row.hour, dayStart, dayEnd, peakEnd),
    tariffTL: tariffForHour(row.hour, dayStart, dayEnd, peakEnd) === 'gündüz' ? 3.2 : tariffForHour(row.hour, dayStart, dayEnd, peakEnd) === 'pik' ? 4.8 : 2.1,
  }))

  return (
    <div>
      <PageHeader
        title="Akıllı Zaman Çizelgesi"
        description="24 saatlik tarife, ısıtma, havalandırma ve sulama planı"
      />

      <Card title="Tarife dönemleri">
        <div className="flex flex-wrap gap-3 text-sm">
          <span className={cn('rounded-lg border px-3 py-2', tariffBg.gündüz)}>
            Gündüz: {String(dayStart).padStart(2, '0')}:00 – {String(dayEnd).padStart(2, '0')}:00
          </span>
          <span className={cn('rounded-lg border px-3 py-2', tariffBg.pik)}>
            Pik: {String(dayEnd).padStart(2, '0')}:00 – {String(peakEnd).padStart(2, '0')}:00
          </span>
          <span className={cn('rounded-lg border px-3 py-2', tariffBg.gece)}>
            Gece: {String(peakEnd).padStart(2, '0')}:00 – {String(dayStart).padStart(2, '0')}:00 (gece yarısını geçer)
          </span>
        </div>
        <p className="mt-3 text-xs text-text-secondary">
          Gece dönemi gece yarısını geçerek iki parçada gösterilir. Saatler Ayarlar’dan güncellenebilir.
        </p>
      </Card>

      <Card title="Saatlik zaman çizelgesi" className="mt-4">
        <div className="overflow-x-auto pb-2">
          <div className="flex min-w-[960px] gap-1">
            {schedule.map((h) => (
              <div key={h.hour} className="flex-1 min-w-[36px]">
                <div
                  className={cn(
                    'mb-2 rounded-t-md border px-0.5 py-2 text-center text-[10px] font-medium leading-tight',
                    tariffBg[h.tariff],
                  )}
                  title={`Tarife: ${h.tariffTL} TL/kWh`}
                >
                  {h.label}
                </div>
                <div className="space-y-1">
                  <div className="h-8 rounded bg-primary/20" style={{ opacity: h.heating / 25 }} title={`Isıtma set: ${h.heating}°C`} />
                  <div className="h-8 rounded bg-sky-200" style={{ opacity: h.ventilation / 100 }} title={`Havalandırma: %${h.ventilation}`} />
                  <div className="h-8 rounded bg-blue-500/30" style={{ opacity: h.irrigation / 100 || 0.15 }} title={`Sulama: %${h.irrigation}`} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-text-secondary">
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-primary/40" /> Isıtma planı</span>
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-sky-200" /> Havalandırma</span>
          <span className="flex items-center gap-2"><span className="h-3 w-3 rounded bg-blue-500/40" /> Sulama</span>
        </div>
        <SampleDataNote className="mt-3" />
      </Card>

      <Card title="AI optimizasyon notları" className="mt-4">
        <ul className="list-disc space-y-2 pl-5 text-sm text-text-main">
          <li>17:00 öncesi set noktasını 0,5°C düşürerek pik saat maliyetini azaltın.</li>
          <li>Sulamayı 22:30’a kaydırmak gece tarifesinde su pompası enerji tüketimini yaklaşık %11 azaltır.</li>
          <li>10:00–15:00 arası kademeli havalandırma ile VPD hedefi korunur.</li>
        </ul>
      </Card>
    </div>
  )
}