export function SampleDataNote({ className = '' }: { className?: string }) {
  return (
    <p className={`text-xs text-text-secondary/80 ${className}`.trim()}>Örnek veriler</p>
  )
}