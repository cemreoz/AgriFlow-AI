import {
  Activity,
  Brain,
  Clock,
  Droplets,
  FileText,
  LayoutDashboard,
  LineChart,
  Warehouse,
  Zap,
  type LucideIcon,
} from 'lucide-react'

const map: Record<string, LucideIcon> = {
  LayoutDashboard,
  Warehouse,
  Clock,
  Brain,
  Zap,
  Droplets,
  LineChart,
  FileText,
  Activity,
}

export function NavIcon({ name, size = 20 }: { name: string; size?: number }) {
  const Icon = map[name] ?? LayoutDashboard
  return <Icon size={size} />
}