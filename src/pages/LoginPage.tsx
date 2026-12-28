import { Leaf } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import { useAuth } from '../context/AuthContext'

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await login(email, password)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Giriş yapılamadı.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <form onSubmit={onSubmit} className="w-full max-w-md rounded-xl border border-black/[0.04] bg-card p-6 shadow-card">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-white">
            <Leaf size={20} />
          </div>
          <div>
            <h1 className="text-lg font-semibold">AgriFlow AI</h1>
            <p className="text-sm text-text-secondary">Hesabınıza giriş yapın</p>
          </div>
        </div>
        <label className="block text-sm text-text-secondary">
          E-posta
          <input
            type="email"
            required
            className="mt-1 min-h-12 w-full rounded-lg border border-black/10 px-3"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="mt-4 block text-sm text-text-secondary">
          Şifre
          <input
            type="password"
            required
            minLength={8}
            className="mt-1 min-h-12 w-full rounded-lg border border-black/10 px-3"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="mt-5 min-h-12 w-full rounded-lg bg-primary text-sm font-medium text-white hover:bg-primary-light disabled:opacity-60"
        >
          {submitting ? 'Giriş yapılıyor…' : 'Giriş yap'}
        </button>
        <p className="mt-4 text-center text-sm text-text-secondary">
          Hesabınız yok mu?{' '}
          <Link to="/kayit" className="font-medium text-primary hover:underline">
            Kayıt olun
          </Link>
        </p>
      </form>
    </div>
  )
}
