import { Screen } from '@/components/layout/Screen'
import { EmptyState, UnavailableState } from '@/components/ui/AsyncState'

export default function NotificationsScreen() {
  return (
    <Screen>
      <UnavailableState message="Bildirim servisi backend'de henüz yok. Sahte bildirim gösterilmez." />
      <EmptyState message="Gösterilecek gerçek bildirim yok." />
    </Screen>
  )
}
