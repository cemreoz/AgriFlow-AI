import { ChevronRight, Home } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { navItems } from '../../data/mockData'

export function Breadcrumbs() {
  const { pathname } = useLocation()
  const current = navItems.find((n) => n.path === pathname) ?? navItems[0]

  return (
    <nav className="mb-2 flex items-center gap-1 text-sm text-text-secondary" aria-label="Breadcrumb">
      <Link to="/" className="flex items-center gap-1 hover:text-primary">
        <Home size={16} />
        <span className="sr-only">Ana sayfa</span>
      </Link>
      <ChevronRight size={14} className="opacity-50" />
      <span className="font-medium text-text-main">{current.label}</span>
    </nav>
  )
}