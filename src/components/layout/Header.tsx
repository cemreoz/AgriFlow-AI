import { Menu } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { formatDateTR } from '../../lib/utils'
import { GreenhouseSelect } from './GreenhouseSelect'
import { NotificationDropdown } from './NotificationDropdown'
import { ProfileDropdown } from './ProfileDropdown'

export function Header({ onMenuOpen }: { onMenuOpen: () => void }) {
  const { user } = useAuth()
  const firstName = user?.full_name.split(' ')[0] ?? 'Kullanıcı'

  return (
    <header className="sticky top-0 z-20 border-b border-black/[0.06] bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="flex min-h-16 flex-wrap items-center gap-3 px-4 py-3 lg:px-6">
        <button
          type="button"
          className="flex h-12 w-12 items-center justify-center rounded-lg border border-black/10 bg-card lg:hidden"
          onClick={onMenuOpen}
          aria-label="Menüyü aç"
        >
          <Menu size={22} />
        </button>
        <div className="flex-1 min-w-[200px]">
          <p className="text-sm text-text-secondary">Hoş geldiniz, {firstName}</p>
          <p className="text-sm font-medium text-text-main">{formatDateTR()}</p>
        </div>
        <GreenhouseSelect />
        <NotificationDropdown />
        <ProfileDropdown />
      </div>
    </header>
  )
}
