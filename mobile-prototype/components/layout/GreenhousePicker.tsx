import { ChevronDown, Warehouse } from 'lucide-react-native'
import { useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'

import { Card } from '@/components/ui/Card'
import { useApp } from '@/context/AppContext'
import { colors, radius } from '@/constants/theme'

export function GreenhousePicker() {
  const { greenhouses, selectedGreenhouse, setSelectedGreenhouseId } = useApp()
  const [open, setOpen] = useState(false)

  if (!selectedGreenhouse) {
    return (
      <Card style={styles.picker}>
        <View style={styles.row}>
          <Warehouse size={20} color={colors.primary} />
          <View style={styles.flex}>
            <Text style={styles.label}>Aktif sera</Text>
            <Text style={styles.name}>Henüz sera yok</Text>
          </View>
        </View>
      </Card>
    )
  }

  return (
    <>
      <Pressable onPress={() => setOpen(true)}>
        <Card style={styles.picker}>
          <View style={styles.row}>
            <Warehouse size={20} color={colors.primary} />
            <View style={styles.flex}>
              <Text style={styles.label}>Aktif sera</Text>
              <Text style={styles.name} numberOfLines={1}>
                {selectedGreenhouse.name}
              </Text>
            </View>
            <ChevronDown size={20} color={colors.textSecondary} />
          </View>
        </Card>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>Sera seçin</Text>
            {greenhouses.map((g) => (
              <Pressable
                key={g.id}
                style={[styles.option, g.id === selectedGreenhouse.id && styles.optionActive]}
                onPress={() => {
                  setSelectedGreenhouseId(g.id)
                  setOpen(false)
                }}
              >
                <Text style={styles.optionName}>{g.name}</Text>
                <Text style={styles.optionLoc}>{g.location}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  picker: {
    paddingVertical: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  flex: {
    flex: 1,
  },
  label: {
    fontSize: 11,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textMain,
    marginTop: 2,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(36,49,45,0.45)',
    justifyContent: 'flex-end',
    padding: 16,
  },
  sheet: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    gap: 8,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: 4,
  },
  option: {
    padding: 12,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}10`,
  },
  optionName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMain,
  },
  optionLoc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
})
