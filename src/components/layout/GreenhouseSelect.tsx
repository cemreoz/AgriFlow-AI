import { greenhouses } from '../../data/mockData'
import { useApp } from '../../context/AppContext'

export function GreenhouseSelect() {
  const { selectedGreenhouseId, setSelectedGreenhouseId } = useApp()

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