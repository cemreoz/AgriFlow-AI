import { LogOut, Settings, User } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'

export function ProfileDropdown() {
  const [open, setOpen] = useState(false)
  const { setSettingsOpen, addToast } = useApp()
  const { user, logout } = useAuth()

  return (
    <div className="relative">
      <button
        type="button"
        className="flex min-h-12 items-center gap-2 rounded-lg border border-black/10 bg-card pl-2 pr-3 shadow-sm hover:bg-background"
        onClick={() => setOpen(!open)}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-primary">
          <User size={18} />
        </div>
        <div className="hidden text-left sm:block">
          <p className="text-sm font-medium text-text-main">{user?.full_name ?? 'Kullanıcı'}</p>
          <p className="text-xs text-text-secondary">{user?.email ?? ''}</p>
        </div>
      </button>
      {open && (
        <>
          <button type="button" className="fixed inset-0 z-30" onClick={() => setOpen(false)} aria-label="Kapat" />
          <div className="absolute right-0 z-40 mt-2 w-52 rounded-xl border border-black/10 bg-card py-2 shadow-lg">
            <button
              type="button"
              className="flex min-h-12 w-full items-center gap-2 px-4 text-sm hover:bg-background"
              onClick={() => {
                setSettingsOpen(true)
                setOpen(false)
              }}
            >
              <Settings size={18} />
              Ayarlar
            </button>
            <button
              type="button"
              className="flex min-h-12 w-full items-center gap-2 px-4 text-sm text-text-secondary hover:bg-background"
              onClick={() => {
                logout()
                addToast('Oturum kapatıldı.', 'info')
                setOpen(false)
              }}
            >
              <LogOut size={18} />
              Çıkış yap
            </button>
          </div>
        </>
      )}
    </div>
  )
}
