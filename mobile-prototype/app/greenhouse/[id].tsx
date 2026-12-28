import { useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native'

import { createBlock, deleteBlock, deleteGreenhouse, getGreenhouse, listBlocks, listMeasurements, updateBlock, updateGreenhouse } from '@/api/endpoints'
import { mapGreenhouse } from '@/api/mappers'
import type { HealthStatus } from '@/api/types'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/AsyncState'
import { Card } from '@/components/ui/Card'
import { FormField } from '@/components/ui/FormField'
import { MetricBadge } from '@/components/ui/StatusBadge'
import { useApp } from '@/context/AppContext'
import { colors, radius } from '@/constants/theme'
import type { Greenhouse } from '@/types'

export default function GreenhouseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { refreshGreenhouses } = useApp()
  const [gh, setGh] = useState<Greenhouse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [edit, setEdit] = useState({
    name: '',
    location: '',
    area: '',
    crop_type: '',
    growth_stage: '',
    status: 'normal' as HealthStatus,
  })
  const [blockForm, setBlockForm] = useState({ name: '', area: '', crop_type: '' })
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const load = async () => {
    if (!id) return
    try {
      const [greenhouse, blocks, measurements] = await Promise.all([
        getGreenhouse(id),
        listBlocks(id),
        listMeasurements(id, { limit: 200 }),
      ])
      const mapped = mapGreenhouse(greenhouse, blocks, measurements)
      setError(null)
      setGh(mapped)
      setEdit({
        name: mapped.name,
        location: mapped.location,
        area: String(mapped.areaM2),
        crop_type: mapped.crop,
        growth_stage: mapped.growthStage === 'Belirtilmedi' ? '' : mapped.growthStage,
        status: mapped.health,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sera yüklenemedi.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    void (async () => {
      await load()
      if (cancelled) return
    })()
    return () => {
      cancelled = true
    }
    // load is recreated each render; id is the fetch key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const onUpdate = async () => {
    if (!id) return
    setSaving(true)
    try {
      await updateGreenhouse(id, {
        name: edit.name,
        location: edit.location,
        area: edit.area,
        crop_type: edit.crop_type,
        growth_stage: edit.growth_stage || null,
        status: edit.status,
      })
      await refreshGreenhouses()
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sera güncellenemedi.')
    } finally {
      setSaving(false)
    }
  }

  const onDelete = () => {
    if (!id) return
    Alert.alert('Serayı sil', 'Bu sera silinsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await deleteGreenhouse(id)
              await refreshGreenhouses()
              router.replace('/(tabs)/greenhouses')
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Sera silinemedi.')
            }
          })()
        },
      },
    ])
  }

  const onSaveBlock = async () => {
    if (!id) return
    setSaving(true)
    try {
      if (editingBlockId) {
        await updateBlock(id, editingBlockId, {
          name: blockForm.name,
          area: blockForm.area,
          crop_type: blockForm.crop_type || null,
        })
      } else {
        await createBlock(id, {
          name: blockForm.name,
          area: blockForm.area,
          crop_type: blockForm.crop_type || null,
        })
      }
      setBlockForm({ name: '', area: '', crop_type: '' })
      setEditingBlockId(null)
      await refreshGreenhouses()
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Blok kaydedilemedi.')
    } finally {
      setSaving(false)
    }
  }

  const onDeleteBlock = (blockId: string) => {
    if (!id) return
    Alert.alert('Bloğu sil', 'Bu blok silinsin mi?', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await deleteBlock(id, blockId)
              await refreshGreenhouses()
              await load()
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Blok silinemedi.')
            }
          })()
        },
      },
    ])
  }

  if (loading) {
    return (
      <Screen>
        <LoadingState message="Sera yükleniyor..." />
      </Screen>
    )
  }

  if (error && !gh) {
    return (
      <Screen>
        <ErrorState message={error} onRetry={() => void load()} />
      </Screen>
    )
  }

  if (!gh) {
    return (
      <Screen>
        <EmptyState message="Sera bulunamadı." />
      </Screen>
    )
  }

  return (
    <Screen>
      {error ? <ErrorState message={error} /> : null}
      <Card>
        <Text style={styles.title}>{gh.name}</Text>
        <Text style={styles.sub}>{gh.location}</Text>
        <View style={styles.row}>
          <Text style={styles.meta}>Alan: {gh.areaM2.toLocaleString('tr-TR')} m²</Text>
          <MetricBadge status={gh.health} />
        </View>
        <Text style={styles.meta}>Ürün: {gh.crop}</Text>
        <Text style={styles.meta}>Büyüme dönemi: {gh.growthStage}</Text>
        <Text style={styles.meta}>
          Anlık:{' '}
          {gh.temperature == null ? 'sıcaklık kaydı yok' : `${gh.temperature}°C`} ·{' '}
          {gh.humidity == null ? 'nem kaydı yok' : `%${gh.humidity} nem`}
        </Text>
      </Card>

      <Text style={styles.section}>Sera düzenle</Text>
      <Card>
        <FormField label="Ad" value={edit.name} onChangeText={(name) => setEdit({ ...edit, name })} />
        <FormField label="Konum" value={edit.location} onChangeText={(location) => setEdit({ ...edit, location })} />
        <FormField label="Alan (m²)" value={edit.area} onChangeText={(area) => setEdit({ ...edit, area })} keyboardType="decimal-pad" />
        <FormField label="Ürün" value={edit.crop_type} onChangeText={(crop_type) => setEdit({ ...edit, crop_type })} />
        <FormField
          label="Büyüme dönemi"
          value={edit.growth_stage}
          onChangeText={(growth_stage) => setEdit({ ...edit, growth_stage })}
        />
        <Pressable style={styles.btn} onPress={onUpdate} disabled={saving}>
          <Text style={styles.btnText}>{saving ? 'Kaydediliyor...' : 'Değişiklikleri kaydet'}</Text>
        </Pressable>
        <Pressable style={styles.deleteBtn} onPress={onDelete}>
          <Text style={styles.deleteText}>Serayı sil</Text>
        </Pressable>
      </Card>

      <Text style={styles.section}>Bloklar</Text>
      {gh.blocks.length === 0 ? <EmptyState message="Bu serada henüz blok yok." /> : null}
      {gh.blocks.map((b) => (
        <Card key={b.id} style={styles.block}>
          <View style={styles.blockHead}>
            <Text style={styles.blockName}>{b.name}</Text>
            <MetricBadge status={b.status} />
          </View>
          <Text style={styles.blockMeta}>{b.areaM2.toLocaleString('tr-TR')} m²</Text>
          <Text style={styles.blockMeta}>Toprak nemi: {b.moisture == null ? 'Kayıt yok' : `%${b.moisture}`}</Text>
          <Text style={styles.blockMeta}>Son sulama: {b.lastIrrigation}</Text>
          <View style={styles.blockActions}>
            <Pressable
              onPress={() => {
                setEditingBlockId(b.id)
                setBlockForm({ name: b.name, area: String(b.areaM2), crop_type: b.cropType ?? '' })
              }}
            >
              <Text style={styles.link}>Düzenle</Text>
            </Pressable>
            <Pressable onPress={() => onDeleteBlock(b.id)}>
              <Text style={styles.deleteText}>Sil</Text>
            </Pressable>
          </View>
        </Card>
      ))}

      <Card>
        <Text style={styles.formTitle}>{editingBlockId ? 'Bloğu düzenle' : 'Blok ekle'}</Text>
        <FormField label="Ad" value={blockForm.name} onChangeText={(name) => setBlockForm({ ...blockForm, name })} />
        <FormField
          label="Alan (m²)"
          value={blockForm.area}
          onChangeText={(area) => setBlockForm({ ...blockForm, area })}
          keyboardType="decimal-pad"
        />
        <FormField
          label="Ürün"
          value={blockForm.crop_type}
          onChangeText={(crop_type) => setBlockForm({ ...blockForm, crop_type })}
        />
        <Pressable style={styles.btn} onPress={onSaveBlock} disabled={saving}>
          <Text style={styles.btnText}>{saving ? 'Kaydediliyor...' : editingBlockId ? 'Bloğu güncelle' : 'Blok ekle'}</Text>
        </Pressable>
      </Card>
    </Screen>
  )
}

const styles = StyleSheet.create({
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textMain,
  },
  sub: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  meta: {
    fontSize: 13,
    color: colors.textMain,
    marginTop: 6,
  },
  section: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
    marginVertical: 12,
  },
  block: {
    marginBottom: 10,
  },
  blockHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  blockName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
    flex: 1,
  },
  blockMeta: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  blockActions: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 10,
  },
  link: {
    color: colors.primary,
    fontWeight: '700',
  },
  formTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 8,
  },
  btn: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  btnText: {
    color: '#fff',
    fontWeight: '700',
  },
  deleteBtn: {
    marginTop: 10,
    alignItems: 'center',
  },
  deleteText: {
    color: colors.critical,
    fontWeight: '700',
  },
})
