import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Btn } from '../components/ui'

export default function Login() {
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('platform@bespoke.local')
  const [password, setPassword] = useState('Platform@Secure123!')
  const [totpCode, setTotpCode] = useState('')
  const [needs2FA, setNeeds2FA] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (user?.role === 'PLATFORM_ADMIN' && user?.organization?.isPlatform) {
    return <Navigate to="/" replace />
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Email and password are required')
      return
    }
    setSubmitting(true)
    try {
      const loggedIn = await login(email.trim(), password, totpCode || undefined)
      if (!(loggedIn.role === 'PLATFORM_ADMIN' && loggedIn.organization?.isPlatform)) {
        await logout()
        setError('This Admin app is only for managing all companies. Investigation companies should use the frontend CRM.')
        return
      }
      navigate('/')
    } catch (err) {
      if (err.payload?.requires2FA) {
        setNeeds2FA(true)
        setError(err.message || 'Enter your authenticator code')
      } else {
        setError(err.message || 'Login failed')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen overflow-y-auto bg-[var(--crm-rail)] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-xl border border-[var(--crm-border)] p-6 sm:p-8">
        <p className="text-xs uppercase tracking-widest text-[var(--crm-muted)]">Investigators CRM</p>
        <h1 className="text-2xl font-semibold text-[var(--crm-text)] mt-2">Platform admin</h1>
        <p className="text-sm text-[var(--crm-muted)] mt-1">
          Manage every investigation company — trials, plans, suspend / activate, and users.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@company.com"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-800"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-800"
              required
            />
          </div>
          {needs2FA && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1" htmlFor="totp">
                Authenticator code
              </label>
              <input
                id="totp"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="6-digit code"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-800"
              />
            </div>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Btn type="submit" loading={submitting} className="w-full py-2.5 font-medium">
            {submitting ? 'Signing in…' : 'Sign in'}
          </Btn>
        </form>
      </div>
    </div>
  )
}
