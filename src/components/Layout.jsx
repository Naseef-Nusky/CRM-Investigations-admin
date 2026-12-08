import { useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const MODULES = [
  {
    id: 'dashboard',
    label: 'Platform',
    to: '/',
    end: true,
    lists: [
      { label: 'All companies', to: '/' },
      { label: 'Trials', to: '/?status=TRIAL' },
      { label: 'Active', to: '/?status=ACTIVE' },
      { label: 'Suspended', to: '/?status=SUSPENDED' },
    ],
  },
]

function Icon() {
  return (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 13h7V4H4v9zm9 7h7V4h-7v16zM4 20h7v-5H4v5z" />
    </svg>
  )
}

function breadcrumb(pathname) {
  if (pathname === '/') return 'Companies'
  const parts = pathname.split('/').filter(Boolean)
  return parts
    .map((p) => p.replace(/-/g, ' '))
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' › ')
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [mobileNav, setMobileNav] = useState(false)
  const active = useMemo(() => MODULES[0], [])

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen flex bg-[var(--crm-bg)] text-[var(--crm-text)]">
      <aside className="hidden md:flex w-16 shrink-0 flex-col bg-[var(--crm-rail)] text-slate-200">
        <div className="h-14 flex items-center justify-center border-b border-white/10">
          <span className="h-8 w-8 rounded-full bg-[var(--crm-accent)] text-[var(--crm-rail)] text-xs font-bold flex items-center justify-center">
            P
          </span>
        </div>
        <nav className="flex-1 py-2 space-y-1 overflow-y-auto">
          {MODULES.map((m) => (
            <NavLink
              key={m.id}
              to={m.to}
              end={m.end}
              title={m.label}
              className={({ isActive }) =>
                `mx-1.5 flex flex-col items-center gap-1 rounded-md px-1 py-2 text-[10px] leading-tight ${
                  isActive
                    ? 'bg-[var(--crm-accent)] text-[var(--crm-rail)] font-semibold'
                    : 'text-slate-300 hover:bg-[var(--crm-rail-hover)] hover:text-white'
                }`
              }
            >
              <Icon />
              <span className="truncate max-w-full px-0.5 text-center">{m.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <aside className="hidden lg:flex w-56 shrink-0 flex-col border-r border-[var(--crm-border)] bg-white">
        <div className="px-4 py-4 border-b border-[var(--crm-border)]">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--crm-muted)]">Platform admin</p>
          <h1 className="text-base font-semibold mt-1">All companies</h1>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
          {(active?.lists || []).map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `block rounded px-3 py-2 text-sm ${
                  isActive
                    ? 'bg-[#e6f7fb] text-[var(--crm-accent-strong)] font-medium'
                    : 'text-[var(--crm-muted)] hover:bg-[var(--crm-bg)] hover:text-[var(--crm-text)]'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-[var(--crm-border)] px-4 py-3 text-sm">
          <p className="font-medium truncate">
            {user?.firstName} {user?.lastName}
          </p>
          <p className="text-xs text-[var(--crm-muted)] mt-0.5">Platform admin</p>
          <button type="button" onClick={handleLogout} className="mt-2 text-xs text-[var(--crm-accent-strong)] underline">
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 shrink-0 border-b border-[var(--crm-border)] bg-white flex items-center gap-3 px-3 md:px-4">
          <button
            type="button"
            className="md:hidden rounded border border-[var(--crm-border)] px-2.5 py-1.5 text-sm"
            onClick={() => setMobileNav((v) => !v)}
          >
            Menu
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[var(--crm-muted)] truncate">Platform › {breadcrumb(location.pathname)}</p>
          </div>
        </header>

        {mobileNav && (
          <div className="md:hidden border-b border-[var(--crm-border)] bg-white px-3 py-3 space-y-1">
            {MODULES.map((m) => (
              <NavLink
                key={m.id}
                to={m.to}
                end={m.end}
                onClick={() => setMobileNav(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded px-3 py-2 text-sm ${
                    isActive ? 'bg-[#e6f7fb] text-[var(--crm-accent-strong)]' : 'text-[var(--crm-text)]'
                  }`}
                >
                <Icon />
                {m.label}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={handleLogout}
              className="block w-full text-left px-3 py-2 text-sm text-[var(--crm-accent-strong)]"
            >
              Sign out
            </button>
          </div>
        )}

        <main className="flex-1 overflow-auto">
          <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
