import { useState } from 'react'
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native'
import { Download, FileSpreadsheet, FileText } from 'lucide-react-native'

import { Screen } from '@/components/layout/Screen'
import { Card } from '@/components/ui/Card'
import { reportCards } from '@/data/mockData'
import { colors, radius } from '@/constants/theme'

export default function ReportsScreen() {
  const [selected, setSelected] = useState<string[]>([])

  const toggle = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const exportMock = (type: 'csv' | 'pdf') => {
  Alert.alert(
      'Dışa aktarma',
      `${type.toUpperCase()} dışa aktarma hazırlandı.`,
    )
  }

  return (
    <Screen>
      {reportCards.map((r) => (
        <Pressable key={r.id} onPress={() => toggle(r.id)}>
          <Card style={[styles.card, selected.includes(r.id) && styles.cardSelected]}>
            <Text style={styles.title}>{r.title}</Text>
            <Text style={styles.desc}>{r.desc}</Text>
            <Text style={styles.updated}>Güncelleme: {r.updated}</Text>
          </Card>
        </Pressable>
      ))}

      <Text style={styles.section}>Dışa aktarma</Text>
      <View style={styles.exportRow}>
        <Pressable style={styles.exportBtn} onPress={() => exportMock('csv')}>
          <FileSpreadsheet size={20} color={colors.primary} />
          <Text style={styles.exportText}>CSV indir</Text>
          <Download size={16} color={colors.textSecondary} />
        </Pressable>
        <Pressable style={styles.exportBtn} onPress={() => exportMock('pdf')}>
          <FileText size={20} color={colors.primary} />
          <Text style={styles.exportText}>PDF indir</Text>
          <Download size={16} color={colors.textSecondary} />
        </Pressable>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 10,
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}08`,
  },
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
  updated: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 8,
  },
  section: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
    marginVertical: 10,
  },
  exportRow: {
    gap: 10,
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
  },
  exportText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMain,
  },
})