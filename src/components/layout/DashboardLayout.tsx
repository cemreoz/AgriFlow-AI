import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { ToastStack } from '../ui/ToastStack'
import { Breadcrumbs } from './Breadcrumbs'
import { Header } from './Header'
import { SettingsPanel } from './SettingsPanel'
import { Sidebar } from './Sidebar'

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onMenuOpen={() => setSidebarOpen(true)} />
        <main className="flex-1 p-4 lg:p-6">
          <Breadcrumbs />
          <Outlet />
        </main>
      </div>
      <SettingsPanel />
      <ToastStack />
    </div>
  )
}