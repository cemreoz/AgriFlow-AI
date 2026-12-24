import { X } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export function SettingsPanel() {
  const { settingsOpen, setSettingsOpen, tariffSettings, setTariffSettings, addToast } = useApp()

  if (!settingsOpen) return null

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-50 bg-black/40"
        onClick={() => setSettingsOpen(false)}
        aria-label="Ayarları kapat"
      />
      <div className="fixed right-0 top-0 z-[60] flex h-full w-full max-w-md flex-col bg-card shadow-xl">
        <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4">
          <h2 className="text-lg font-semibold">Ayarlar</h2>
          <button
            type="button"
            className="flex h-12 w-12 items-center justify-center rounded-lg"
            onClick={() => setSettingsOpen(false)}
          >
            <X size={22} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <section>
            <h3 className="text-sm font-semibold text-text-main">Tarife dönemleri</h3>
            <p className="mt-1 text-xs text-text-secondary">Elektrik tarife dönemleri için başlangıç ve bitiş saatleri.</p>
            <div className="mt-4 grid grid-cols-3 gap-3">
              <label className="text-xs text-text-secondary">
                Gündüz başlangıç
                <input
                  type="number"
                  min={0}
                  max={23}
                  className="mt-1 w-full min-h-12 rounded-lg border border-black/10 px-3"
                  value={tariffSettings.dayStart}
                  onChange={(e) =>
                    setTariffSettings({ ...tariffSettings, dayStart: Number(e.target.value) })
                  }
                />
              </label>
              <label className="text-xs text-text-secondary">
                Gündüz bitiş
                <input
                  type="number"
                  min={0}
                  max={23}
                  className="mt-1 w-full min-h-12 rounded-lg border border-black/10 px-3"
                  value={tariffSettings.dayEnd}
                  onChange={(e) =>
                    setTariffSettings({ ...tariffSettings, dayEnd: Number(e.target.value) })
                  }
                />
              </label>
              <label className="text-xs text-text-secondary">
                Pik bitiş
                <input
                  type="number"
                  min={0}
                  max={23}
                  className="mt-1 w-full min-h-12 rounded-lg border border-black/10 px-3"
                  value={tariffSettings.peakEnd}
                  onChange={(e) =>
                    setTariffSettings({ ...tariffSettings, peakEnd: Number(e.target.value) })
                  }
                />
              </label>
            </div>
          </section>
          <section>
            <h3 className="text-sm font-semibold">Bildirimler</h3>
            <label className="mt-3 flex min-h-12 items-center gap-3 text-sm">
              <input type="checkbox" defaultChecked className="h-5 w-5 accent-primary" />
              AI öneri bildirimleri
            </label>
            <label className="flex min-h-12 items-center gap-3 text-sm">
              <input type="checkbox" defaultChecked className="h-5 w-5 accent-primary" />
              Sensör uyarıları
            </label>
          </section>
          <button
            type="button"
            className="min-h-12 w-full rounded-lg bg-primary text-sm font-medium text-white hover:bg-primary-light"
            onClick={() => {
              addToast('Ayarlar kaydedildi.', 'success')
              setSettingsOpen(false)
            }}
          >
            Kaydet
          </button>
        </div>
      </div>
    </>
  )
}