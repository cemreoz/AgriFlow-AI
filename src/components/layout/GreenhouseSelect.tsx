import { useApp } from '../../context/AppContext'

export function GreenhouseSelect() {
  const { selectedGreenhouseId, setSelectedGreenhouseId, greenhouses } = useApp()

  if (greenhouses.length === 0) {
    return (
      <span className="rounded-lg border border-black/10 bg-card px-3 py-3 text-sm text-text-secondary">
        Sera yok
      </span>
    )
  }

  return (
    <select
      className="min-h-12 rounded-lg border border-black/10 bg-card px-3 text-sm text-text-main shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
      value={selectedGreenhouseId}
      onChange={(e) => setSelectedGreenhouseId(e.target.value)}
      aria-label="Sera seçimi"
    >
      {greenhouses.map((g) => (
        <option key={g.id} value={g.id}>
          {g.name}
        </option>
      ))}
    </select>
  )
}
