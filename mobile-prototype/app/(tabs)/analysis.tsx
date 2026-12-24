import { Activity, Clock, Droplets, FileText, LineChart, Zap } from 'lucide-react-native'
import { StyleSheet, Text, View } from 'react-native'

import { AppHeader } from '@/components/layout/AppHeader'
import { Screen } from '@/components/layout/Screen'
import { MenuRow } from '@/components/ui/MenuRow'
import { colors, spacing } from '@/constants/theme'

export default function AnalysisHubScreen() {
  return (
    <Screen>
      <AppHeader title="Analizler" subtitle="Enerji, su ve performans" />

      <Text style={styles.section}>Operasyon</Text>
      <MenuRow title="Akıllı Zaman Çizelgesi" subtitle="24 saatlik plan ve tarifeler" href="/schedule" icon={Clock} />
      <MenuRow title="Sensör ve Sistem Durumu" subtitle="Cihaz ve sensör bağlantıları" href="/sensors" icon={Activity} />

      <Text style={styles.section}>Kaynak kullanımı</Text>
      <MenuRow title="Enerji ve Maliyet" subtitle="Tüketim, tarife ve TL/kg" href="/energy" icon={Zap} />
      <MenuRow title="Su ve Sulama" subtitle="Program ve blok tüketimi" href="/water" icon={Droplets} />

      <Text style={styles.section}>Raporlama</Text>
      <MenuRow title="Geçmiş Analizler" subtitle="Tarih aralığı ve grafikler" href="/history" icon={LineChart} />
      <MenuRow title="Raporlar" subtitle="CSV ve PDF dışa aktarma" href="/reports" icon={FileText} />
      <View style={{ height: spacing.sm }} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  section: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMain,
    marginTop: 8,
    marginBottom: 8,
  },
})