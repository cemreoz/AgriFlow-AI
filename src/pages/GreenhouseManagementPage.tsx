import { MapPin, Ruler } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import {
  createBlock,
  createGreenhouse,
  deleteBlock,
  deleteGreenhouse,
  listBlocks,
  updateBlock,
  updateGreenhouse,
} from '../api/endpoints'
import type { BlockPublic, HealthStatus } from '../api/types'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/AsyncState'
import { PageHeader } from '../components/ui/PageHeader'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useApp } from '../context/AppContext'
import { formatNumberTR } from '../lib/utils'

const emptyGreenhouse = {
  name: '',
  location: '',
  area: '',
  crop_type: '',
  growth_stage: '',
  status: 'normal' as HealthStatus,
}

const emptyBlock = {
  name: '',
  area: '',
  crop_type: '',
  status: 'normal' as HealthStatus,
}

export function GreenhouseManagementPage() {
  const {
    greenhouses,
    greenhousesLoading,
    greenhousesError,
    refreshGreenhouses,
    selectedGreenhouseId,
    setSelectedGreenhouseId,
    addToast,
  } = useApp()
  const [detailId, setDetailId] = useState(selectedGreenhouseId)
  const [blocks, setBlocks] = useState<BlockPublic[]>([])
  const [form, setForm] = useState(emptyGreenhouse)
  const [editForm, setEditForm] = useState(emptyGreenhouse)
  const [blockForm, setBlockForm] = useState(emptyBlock)
  const [saving, setSaving] = useState(false)

  const detail = greenhouses.find((item) => item.id === detailId) ?? greenhouses[0]

  useEffect(() => {
    if (!detail) {
      setBlocks([])
      return
    }
    setEditForm({
      name: detail.name,
      location: detail.location,
      area: String(detail.areaM2),
      crop_type: detail.crop,
      growth_stage: detail.growthStage === 'Belirtilmedi' ? '' : detail.growthStage,
      status: detail.health,
    })
    listBlocks(detail.id)
      .then(setBlocks)
      .catch(() => setBlocks([]))
  }, [detail])

  const onCreateGreenhouse = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    try {
      const created = await createGreenhouse({
        ...form,
        growth_stage: form.growth_stage || null,
      })
      await refreshGreenhouses()
      setDetailId(created.id)
      setSelectedGreenhouseId(created.id)
      setForm(emptyGreenhouse)
      addToast('Sera oluşturuldu.', 'success')
    } catch (error) {
      addToast(error instanceof Error ? error.message : 'Sera oluşturulamadı.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const onUpdateGreenhouse = async () => {
    if (!detail) return
    setSaving(true)
    try {
      await updateGreenhouse(detail.id, {
        name: editForm.name,
        location: editForm.location,
        area: editForm.area,
        crop_type: editForm.crop_type,
        growth_stage: editForm.growth_stage || null,
        status: editForm.status,
      })
      await refreshGreenhouses()
      addToast('Sera güncellendi.', 'success')
    } catch (error) {
      addToast(error instanceof Error ? error.message : 'Sera güncellenemedi.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const onDeleteGreenhouse = async () => {
    if (!detail) return
    setSaving(true)
    try {
      await deleteGreenhouse(detail.id)
      await refreshGreenhouses()
      addToast('Sera silindi.', 'success')
    } catch (error) {
      addToast(error instanceof Error ? error.message : 'Sera silinemedi.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const onCreateBlock = async (event: FormEvent) => {
    event.preventDefault()
    if (!detail) return
    setSaving(true)
    try {
      await createBlock(detail.id, {
        name: blockForm.name,
        area: blockForm.area,
        crop_type: blockForm.crop_type || null,
        status: blockForm.status,
      })
      setBlocks(await listBlocks(detail.id))
      await refreshGreenhouses()
      setBlockForm(emptyBlock)
      addToast('Blok oluşturuldu.', 'success')
    } catch (error) {
      addToast(error instanceof Error ? error.message : 'Blok oluşturulamadı.', 'error')
    } finally {
      setSaving(false)
    }
  }

  if (greenhousesLoading) return <LoadingState />
  if (greenhousesError) return <ErrorState message={greenhousesError} />

  return (
    <div>
      <PageHeader title="Sera Yönetimi" description="Sera ve blok kayıtlarını yönetin" />

      <Card title="Yeni sera" className="mb-6">
        <form onSubmit={onCreateGreenhouse} className="grid gap-3 md:grid-cols-3">
          <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Ad" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Konum" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} required />
          <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Alan m²" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} required />
          <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Ürün" value={form.crop_type} onChange={(e) => setForm({ ...form, crop_type: e.target.value })} required />
          <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Büyüme aşaması" value={form.growth_stage} onChange={(e) => setForm({ ...form, growth_stage: e.target.value })} />
          <button type="submit" disabled={saving} className="min-h-12 rounded-lg bg-primary text-sm font-medium text-white">Sera ekle</button>
        </form>
      </Card>

      {greenhouses.length === 0 ? (
        <EmptyState message="Kayıtlı sera yok." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {greenhouses.map((gh) => (
            <button
              key={gh.id}
              type="button"
              onClick={() => {
                setDetailId(gh.id)
                setSelectedGreenhouseId(gh.id)
              }}
              className={`rounded-xl border bg-card p-5 text-left shadow-card transition ring-2 ring-transparent hover:ring-primary/20 ${
                detail?.id === gh.id ? 'border-primary/40 ring-primary/30' : 'border-black/[0.04]'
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
                  <dd className="font-medium">{gh.temperature ? `${gh.temperature}°C` : '—'}</dd>
                </div>
                <div>
                  <dt className="text-text-secondary">Nem</dt>
                  <dd className="font-medium">{gh.humidity ? `%${gh.humidity}` : '—'}</dd>
                </div>
              </dl>
            </button>
          ))}
        </div>
      )}

      {detail && (
        <Card title={`Detay: ${detail.name}`} className="mt-6">
          <div className="mb-4 grid gap-3 md:grid-cols-3">
            <input className="min-h-12 rounded-lg border border-black/10 px-3" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
            <input className="min-h-12 rounded-lg border border-black/10 px-3" value={editForm.location} onChange={(e) => setEditForm({ ...editForm, location: e.target.value })} />
            <input className="min-h-12 rounded-lg border border-black/10 px-3" value={editForm.area} onChange={(e) => setEditForm({ ...editForm, area: e.target.value })} />
            <input className="min-h-12 rounded-lg border border-black/10 px-3" value={editForm.crop_type} onChange={(e) => setEditForm({ ...editForm, crop_type: e.target.value })} />
            <input className="min-h-12 rounded-lg border border-black/10 px-3" value={editForm.growth_stage} onChange={(e) => setEditForm({ ...editForm, growth_stage: e.target.value })} />
          </div>
          <div className="mb-4 flex flex-wrap gap-2">
            <button type="button" className="min-h-12 rounded-lg border border-black/10 px-4 text-sm" onClick={() => void onUpdateGreenhouse()}>
              Seçili serayı kaydet
            </button>
            <button type="button" className="min-h-12 rounded-lg border border-red-200 bg-red-50 px-4 text-sm text-red-800" onClick={() => void onDeleteGreenhouse()}>
              Serayı sil
            </button>
          </div>
          <form onSubmit={onCreateBlock} className="mb-4 grid gap-3 md:grid-cols-4">
            <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Blok adı" value={blockForm.name} onChange={(e) => setBlockForm({ ...blockForm, name: e.target.value })} required />
            <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Alan m²" value={blockForm.area} onChange={(e) => setBlockForm({ ...blockForm, area: e.target.value })} required />
            <input className="min-h-12 rounded-lg border border-black/10 px-3" placeholder="Ürün" value={blockForm.crop_type} onChange={(e) => setBlockForm({ ...blockForm, crop_type: e.target.value })} />
            <button type="submit" className="min-h-12 rounded-lg bg-primary text-sm font-medium text-white">Blok ekle</button>
          </form>
          {blocks.length === 0 ? (
            <EmptyState message="Bu serada blok yok." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-black/10 text-left text-text-secondary">
                    <th className="pb-3 pr-4 font-medium">Blok</th>
                    <th className="pb-3 pr-4 font-medium">Alan</th>
                    <th className="pb-3 pr-4 font-medium">Son sulama</th>
                    <th className="pb-3 pr-4 font-medium">Durum</th>
                    <th className="pb-3 font-medium">İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {blocks.map((block) => (
                    <tr key={block.id} className="border-b border-black/[0.04]">
                      <td className="py-3 pr-4">
                        <input
                          className="min-h-10 w-full rounded-lg border border-black/10 px-2"
                          defaultValue={block.name}
                          onBlur={(e) => {
                            const name = e.target.value.trim()
                            if (!name || name === block.name) return
                            void updateBlock(detail.id, block.id, { name })
                              .then(async () => {
                                setBlocks(await listBlocks(detail.id))
                                await refreshGreenhouses()
                                addToast('Blok güncellendi.', 'success')
                              })
                              .catch((error: unknown) => addToast(error instanceof Error ? error.message : 'Blok güncellenemedi.', 'error'))
                          }}
                        />
                      </td>
                      <td className="py-3 pr-4">
                        <input
                          className="min-h-10 w-24 rounded-lg border border-black/10 px-2"
                          defaultValue={String(block.area)}
                          onBlur={(e) => {
                            const area = e.target.value.trim()
                            if (!area || area === String(block.area)) return
                            void updateBlock(detail.id, block.id, { area })
                              .then(async () => {
                                setBlocks(await listBlocks(detail.id))
                                await refreshGreenhouses()
                                addToast('Blok güncellendi.', 'success')
                              })
                              .catch((error: unknown) => addToast(error instanceof Error ? error.message : 'Blok güncellenemedi.', 'error'))
                          }}
                        />
                      </td>
                      <td className="py-3 pr-4">{block.last_irrigation_at ? new Date(block.last_irrigation_at).toLocaleString('tr-TR') : 'Kayıt yok'}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={block.status} />
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          className="mr-2 text-primary"
                          onClick={() => {
                            void updateBlock(detail.id, block.id, { status: block.status === 'normal' ? 'optimal' : 'normal' })
                              .then(async () => {
                                setBlocks(await listBlocks(detail.id))
                                addToast('Blok güncellendi.', 'success')
                              })
                              .catch((error: unknown) => addToast(error instanceof Error ? error.message : 'Blok güncellenemedi.', 'error'))
                          }}
                        >
                          Durumu değiştir
                        </button>
                        <button
                          type="button"
                          className="text-red-700"
                          onClick={() => {
                            void deleteBlock(detail.id, block.id)
                              .then(async () => {
                                setBlocks(await listBlocks(detail.id))
                                await refreshGreenhouses()
                                addToast('Blok silindi.', 'success')
                              })
                              .catch((error: unknown) => addToast(error instanceof Error ? error.message : 'Blok silinemedi.', 'error'))
                          }}
                        >
                          Sil
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
