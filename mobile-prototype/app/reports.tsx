import { useState } from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { FileSpreadsheet, FileText } from 'lucide-react-native'

import { pickCsvFile } from '@/api/csv'
import { importMeasurementsCsv } from '@/api/endpoints'
import type { CsvImportResult } from '@/api/types'
import { GreenhousePicker } from '@/components/layout/GreenhousePicker'
import { Screen } from '@/components/layout/Screen'
import { EmptyState, ErrorState, UnavailableState } from '@/components/ui/AsyncState'
import { Card } from '@/components/ui/Card'
import { useApp } from '@/context/AppContext'
import { colors, radius } from '@/constants/theme'

export default function ReportsScreen() {
  const { selectedGreenhouse } = useApp()
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<CsvImportResult | null>(null)

  const onImport = async () => {
    if (!selectedGreenhouse) return
    const file = await pickCsvFile()
    if (!file) return
    setImporting(true)
    setError(null)
    try {
      setResult(await importMeasurementsCsv(selectedGreenhouse.id, file))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV yüklenemedi.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <Screen>
      <GreenhousePicker />
      <UnavailableState message="Enerji, su, maliyet ve AI performans raporlarının PDF/CSV dışa aktarımı backend'de henüz yok." />

      <Text style={styles.section}>CSV ölçüm içe aktarma</Text>
      {!selectedGreenhouse ? <EmptyState message="CSV yüklemek için sera seçin." /> : null}
      <Pressable style={styles.exportBtn} onPress={() => void onImport()} disabled={!selectedGreenhouse || importing}>
        <FileSpreadsheet size={20} color={colors.primary} />
        <Text style={styles.exportText}>{importing ? 'Yükleniyor...' : 'CSV yükle'}</Text>
      </Pressable>
      <Pressable style={styles.exportBtn} disabled>
        <FileText size={20} color={colors.textSecondary} />
        <Text style={styles.exportText}>PDF indir — henüz kullanılamıyor</Text>
      </Pressable>

      {error ? <ErrorState message={error} /> : null}
      {result ? (
        <Card>
          <Text style={styles.title}>Yükleme sonucu</Text>
          <Text style={styles.desc}>
            Başarılı satır: {result.imported} · Hatalı satır: {result.failed}
          </Text>
        </Card>
      ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textMain,
  },
  desc: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  section: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
    marginVertical: 10,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 10,
  },
  exportText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMain,
  },
})
