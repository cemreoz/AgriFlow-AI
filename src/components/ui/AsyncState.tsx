export function LoadingState({ label = 'Yükleniyor…' }: { label?: string }) {
  return (
    <div className="rounded-xl border border-black/[0.04] bg-card p-6 text-sm text-text-secondary shadow-card">
      {label}
    </div>
  )
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
      {message}
    </div>
  )
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-black/[0.04] bg-card p-6 text-sm text-text-secondary shadow-card">
      {message}
    </div>
  )
}
