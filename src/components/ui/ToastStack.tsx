import { X } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { cn } from '../../lib/utils'

export function ToastStack() {
  const { toasts, dismissToast } = useApp()

  if (!toasts.length) return null

  return (
    <div className="fixed bottom-6 right-4 z-[100] flex max-w-sm flex-col gap-2 sm:right-6">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'flex items-start gap-3 rounded-lg border bg-card px-4 py-3 shadow-lg',
            t.type === 'success' && 'border-emerald-200',
            t.type === 'error' && 'border-red-200',
            t.type === 'info' && 'border-primary/30',
          )}
        >
          <p className="flex-1 text-sm text-text-main">{t.message}</p>
          <button
            type="button"
            className="min-h-12 min-w-12 flex items-center justify-center rounded-lg text-text-secondary hover:bg-background"
            onClick={() => dismissToast(t.id)}
            aria-label="Kapat"
          >
            <X size={18} />
          </button>
        </div>
      ))}
    </div>
  )
}