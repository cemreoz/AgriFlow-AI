import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { LoadingState } from '../ui/AsyncState'

export function RequireAuth() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <LoadingState label="Oturum kontrol ediliyor…" />
      </div>
    )
  }

  if (!user) return <Navigate to="/giris" replace />
  return <Outlet />
}
