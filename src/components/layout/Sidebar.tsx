import { Leaf, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { navItems } from '../../data/mockData'
import { cn } from '../../lib/utils'
import { NavIcon } from './NavIcon'

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {open && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          aria-label="Menüyü kapat"
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          'fixed left-0 top-0 z-50 flex h-full w-72 flex-col border-r border-black/[0.06] bg-card shadow-card transition-transform lg:static lg:translate-x-0 lg:shadow-none',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between gap-2 border-b border-black/[0.06] px-5">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white">
              <Leaf size={20} />
            </div>
            <div>
              <p className="text-sm font-semibold text-text-main">AgriFlow AI</p>
              <p className="text-xs text-text-secondary">Sera Yönetim Platformu</p>
            </div>
          </div>
          <button
            type="button"
            className="flex h-12 w-12 items-center justify-center rounded-lg lg:hidden"
            onClick={onClose}
            aria-label="Kapat"
          >
            <X size={22} />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3">
          <ul className="space-y-1">
            {navItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.path === '/'}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-12 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-text-secondary hover:bg-background hover:text-text-main',
                    )
                  }
                >
                  <NavIcon name={item.icon} />
                  <span className="leading-snug">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t border-black/[0.06] p-4 text-xs text-text-secondary">
          AgriFlow © 2026
        </div>
      </aside>
    </>
  )
}