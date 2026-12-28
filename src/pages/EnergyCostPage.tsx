import { useEffect, useState, type FormEvent } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { createTariff, deleteTariff, getDailySavings, getSavingsSummary, updateTariff } from '../api/endpoints'
import { toNumber } from '../api/mappers'
import type { DailySavingsResponse, SavingsSummary } from '../api/types'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/AsyncState'
import { MetricCard } from '../components/ui/MetricCard'
import { PageHeader } from '../components/ui/PageHeader'
import { useApp } from '../context/AppContext'
import { formatNumberTR } from '../lib/utils'

export function EnergyCostPage() {
  const { selectedGreenhouse, tariffs, tariffsError, refreshTariffs, addToast } = useApp()
  const [summary, setSummary] = useState<SavingsSummary | null>(null)
  const [daily, setDaily] = useState<DailySavingsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({
    tariff_name: '',
    day_price: '',
    peak_price: '',
    night_price: '',
    currency: 'TRY',
  })
  const [editForm, setEditForm] = useState({
    tariff_name: '',
    day_price: '',
    peak_price: '',
    night_price: '',
    currency: 'TRY',
  })

  const loadSavings = async (greenhouseId: string) => {
    const [nextSummary, nextDaily] = await Promise.all([
      getSavingsSummary(greenhouseId),
      getDailySavings(greenhouseId),
    ])
    setSummary(nextSummary)
    setDaily(nextDaily)
  }

  useEffect(() => {
    if (!selectedGreenhouse) return
    setLoading(true)
    setError(null)
    loadSavings(selectedGreenhouse.id)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Enerji verileri yüklenemedi.'))
      .finally(() => setLoading(false))
  }, [selectedGreenhouse])

  const onCreateTariff = async (event: FormEvent) => {
    event.preventDefault()
    try {
      await createTariff({
        ...form,
        greenhouse_id: selectedGreenhouse?.id ?? null,
      })
      await refreshTariffs()
      if (selectedGreenhouse) await loadSavings(selectedGreenhouse.id)
      setForm({ tariff_name: '', day_price: '', peak_price: '', night_price: '', currency: 'TRY' })
      addToast('Tarife oluşturuldu.', 'success')
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Tarife oluşturulamadı.', 'error')
    }
  }

  const onUpdateTariff = async (id: string) => {
    try {
      await updateTariff(id, editForm)
      await refreshTariffs()
      if (selectedGreenhouse) await loadSavings(selectedGreenhouse.id)
      setEditingId(null)
      addToast('Tarife güncellendi.', 'success')
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Tarife güncellenemedi.', 'error')
    }
  }

  if (!selectedGreenhouse) return <EmptyState message="Enerji verisi için sera seçin." />
  if (loading) return <LoadingState />
  if (error) return <ErrorState message={error} />

  return (
    <div>
      <PageHeader title="Enerji ve Maliyet" description="Gerçek ölçüm ve tarife verilerine göre maliyet özeti" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Enerji tüketimi" value={toNumber(summary?.energy_consumption_kwh) ?? 0} unit="kWh" status="normal" trend={0} showTrend={false} iconKey="co2" />
        <MetricCard
          label="Elektrik maliyeti"
          value={summary?.energy_cost != null ? (toNumber(summary.energy_cost) ?? '—') : 'Hesaplanamadı'}
          unit={summary?.energy_currency ?? ''}
          status="normal"
          trend={0}
          showTrend={false}
          iconKey="savings"
        />
        <MetricCard
          label="Teorik tasarruf tahmini"
          value={summary?.estimated_savings != null ? (toNumber(summary.estimated_savings) ?? 0) : '—'}
          unit={summary?.estimated_savings_currency ?? ''}
          status="normal"
          trend={0}
          showTrend={false}
          iconKey="savings"
        />
        <MetricCard label="Veri kaynağı" value={summary?.data_source ?? 'none'} unit="" status="normal" trend={0} showTrend={false} iconKey="cost" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card title="Günlük tüketim ve maliyet">
          {!daily || daily.days.length === 0 ? (
            <EmptyState message="Bu dönemde enerji ölçümü yok." />
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={daily.days.map((row) => ({
                tarih: row.date,
                kWh: toNumber(row.energy_consumption_kwh) ?? 0,
                maliyet: toNumber(row.energy_cost) ?? 0,
              }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe8" />
                <XAxis dataKey="tarih" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="kWh" fill="#167C78" name="kWh" radius={[4, 4, 0, 0]} />
                <Bar dataKey="maliyet" fill="#F59E0B" name="Maliyet" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card title="Hesaplama notları">
          {summary?.calculation_notes.length ? (
            <ul className="list-disc space-y-2 pl-5 text-sm text-text-secondary">
              {summary.calculation_notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          ) : (
            <EmptyState message="Hesaplama notu yok." />
          )}
        </Card>
      </div>

      <Card title="Tarifeler" className="mt-4">
        <form onSubmit={onCreateTariff} className="mb-4 grid gap-3 md:grid-cols-5">
          <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Tarife adı" value={form.tariff_name} onChange={(e) => setForm({ ...form, tariff_name: e.target.value })} required />
          <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Gündüz fiyat" value={form.day_price} onChange={(e) => setForm({ ...form, day_price: e.target.value })} required />
          <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Pik fiyat" value={form.peak_price} onChange={(e) => setForm({ ...form, peak_price: e.target.value })} required />
          <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Gece fiyat" value={form.night_price} onChange={(e) => setForm({ ...form, night_price: e.target.value })} required />
          <button type="submit" className="min-h-12 rounded-lg bg-primary text-sm font-medium text-white">Tarife ekle</button>
        </form>
        {tariffsError ? (
          <ErrorState message={tariffsError} />
        ) : tariffs.length === 0 ? (
          <EmptyState message="Kayıtlı tarife yok. Maliyet hesaplanamaz." />
        ) : (
          <div className="space-y-3">
            {tariffs.map((tariff) => (
              <div key={tariff.id} className="rounded-lg border border-black/[0.06] p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{tariff.tariff_name}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="text-primary"
                      onClick={() => {
                        setEditingId(tariff.id)
                        setEditForm({
                          tariff_name: tariff.tariff_name,
                          day_price: String(tariff.day_price),
                          peak_price: String(tariff.peak_price),
                          night_price: String(tariff.night_price),
                          currency: tariff.currency,
                        })
                      }}
                    >
                      Güncelle
                    </button>
                    <button
                      type="button"
                      className="text-red-700"
                      onClick={() => {
                        void deleteTariff(tariff.id)
                          .then(refreshTariffs)
                          .then(() => (selectedGreenhouse ? loadSavings(selectedGreenhouse.id) : undefined))
                          .then(() => addToast('Tarife silindi.', 'success'))
                          .catch((err: unknown) => addToast(err instanceof Error ? err.message : 'Tarife silinemedi.', 'error'))
                      }}
                    >
                      Sil
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-text-secondary">
                  Gündüz {formatNumberTR(toNumber(tariff.day_price) ?? 0, 2)} · Pik {formatNumberTR(toNumber(tariff.peak_price) ?? 0, 2)} · Gece {formatNumberTR(toNumber(tariff.night_price) ?? 0, 2)} {tariff.currency}
                </p>
                <p className="text-text-secondary">
                  Saatler: {tariff.day_start}:00–{tariff.day_end}:00 gündüz, {tariff.peak_start}:00–{tariff.peak_end}:00 pik
                </p>
                {editingId === tariff.id && (
                  <div className="mt-3 grid gap-2 md:grid-cols-5">
                    <input className="min-h-12 rounded-lg border border-black/10 px-3" value={editForm.tariff_name} onChange={(e) => setEditForm({ ...editForm, tariff_name: e.target.value })} />
                    <input className="min-h-12 rounded-lg border border-black/10 px-3" value={editForm.day_price} onChange={(e) => setEditForm({ ...editForm, day_price: e.target.value })} />
                    <input className="min-h-12 rounded-lg border border-black/10 px-3" value={editForm.peak_price} onChange={(e) => setEditForm({ ...editForm, peak_price: e.target.value })} />
                    <input className="min-h-12 rounded-lg border border-black/10 px-3" value={editForm.night_price} onChange={(e) => setEditForm({ ...editForm, night_price: e.target.value })} />
                    <button type="button" className="min-h-12 rounded-lg bg-primary text-sm font-medium text-white" onClick={() => void onUpdateTariff(tariff.id)}>
                      Kaydet
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
