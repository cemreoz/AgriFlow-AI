import { Bell } from 'lucide-react'
import { useState } from 'react'
import { useApp } from '../../context/AppContext'
import { cn } from '../../lib/utils'

export function NotificationDropdown() {
  const [open, setOpen] = useState(false)
  const { notifications, markNotificationRead, markAllNotificationsRead } = useApp()
  const unread = notifications.filter((n) => !n.read).length

  return (
    <div className="relative">
      <button
        type="button"
        className="relative flex min-h-12 min-w-12 items-center justify-center rounded-lg border border-black/10 bg-card text-text-main shadow-sm hover:bg-background"
        onClick={() => setOpen(!open)}
        aria-label="Bildirimler"
      >
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-critical" />
        )}
      </button>
      {open && (
        <>
          <button type="button" className="fixed inset-0 z-30" onClick={() => setOpen(false)} aria-label="Kapat" />
          <div className="absolute right-0 z-40 mt-2 w-80 rounded-xl border border-black/10 bg-card p-3 shadow-lg">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-sm font-semibold">Bildirimler</p>
              <button
                type="button"
                className="text-xs text-primary hover:underline"
                onClick={markAllNotificationsRead}
              >
                Tümünü okundu işaretle
              </button>
            </div>
            <ul className="max-h-72 space-y-2 overflow-y-auto">
              {notifications.length === 0 && (
                <li className="px-3 py-2 text-sm text-text-secondary">Bildirim yok.</li>
              )}
              {notifications.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={cn(
                      'w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-background',
                      !n.read && 'bg-primary/5',
                    )}
                    onClick={() => markNotificationRead(n.id)}
                  >
                    <p className="font-medium text-text-main">{n.title}</p>
                    <p className="text-xs text-text-secondary">{n.message}</p>
                    <p className="mt-1 text-xs text-text-secondary">{n.time}</p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}