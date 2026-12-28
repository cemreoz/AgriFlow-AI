import { X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { updateTariff } from '../../api/endpoints'

export function SettingsPanel() {
  const { settingsOpen, setSettingsOpen, tariffs, refreshTariffs, addToast } = useApp()
  const tariff = tariffs[0]

  if (!settingsOpen) return null

  return (
    <>
      <button type="button" className="fixed inset-0 z-50 bg-black/40" onClick={() => setSettingsOpen(false)} aria-label="Ayarları kapat" />
      <div className="fixed right-0 top-0 z-[60] flex h-full w-full max-w-md flex-col bg-card shadow-xl">
        <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4">
          <h2 className="text-lg font-semibold">Ayarlar</h2>
          <button type="button" className="flex h-12 w-12 items-center justify-center rounded-lg" onClick={() => setSettingsOpen(false)}>
            <X size={22} />
          </button>
        </div>
        <div className="flex-1 space-y-6 overflow-y-auto p-5">
          <section>
            <h3 className="text-sm font-semibold text-text-main">Tarife dönemleri</h3>
            {!tariff ? (
              <p className="mt-2 text-sm text-text-secondary">Kayıtlı tarife yok.</p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3">
                {([
                  ['day_start', 'Gündüz başlangıç', tariff.day_start],
                  ['day_end', 'Gündüz bitiş', tariff.day_end],
                  ['peak_start', 'Pik başlangıç', tariff.peak_start],
                  ['peak_end', 'Pik bitiş', tariff.peak_end],
                ] as const).map(([key, label, value]) => (
                  <label key={key} className="text-xs text-text-secondary">
                    {label}
                    <input
                      type="number"
                      min={0}
                      max={23}
                      className="mt-1 min-h-12 w-full rounded-lg border border-black/10 px-3"
                      defaultValue={value}
                      onBlur={(e) => {
                        void updateTariff(tariff.id, { [key]: Number(e.target.value) })
                          .then(refreshTariffs)
                          .then(() => addToast('Tarife güncellendi.', 'success'))
                          .catch((error: unknown) => addToast(error instanceof Error ? error.message : 'Tarife güncellenemedi.', 'error'))
                      }}
                    />
                  </label>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  )
}
