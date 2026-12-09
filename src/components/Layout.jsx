import { useMemo, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PageMetaProvider, usePageMeta } from '../context/PageMetaContext'
import MobileTabBar from './MobileTabBar'

const NAV = [
  { id: 'all', label: 'All companies', to: '/', status: '', icon: 'grid' },
  { id: 'trial', label: 'Trials', to: '/?status=TRIAL', status: 'TRIAL', icon: 'clock' },
  { id: 'active', label: 'Active', to: '/?status=ACTIVE', status: 'ACTIVE', icon: 'check' },
  { id: 'suspended', label: 'Suspended', to: '/?status=SUSPENDED', status: 'SUSPENDED', icon: 'pause' },
]

function NavIcon({ name }) {
  const common = 'w-[18px] h-[18px] shrink-0'
  switch (name) {
    case 'clock':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l2.5 1.5" />
        </svg>
      )
    case 'check':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="8" />
          <path d="M8.5 12.5l2.2 2.2 4.8-5" />
        </svg>
      )
    case 'pause':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="8" />
          <path d="M10 9v6M14 9v6" />
        </svg>
      )
    default:
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z" />
        </svg>
      )
  }
}

function isOpaqueId(value) {
  return /^c[a-z0-9]{20,}$/i.test(value)
}

function breadcrumb(pathname, crumb) {
  if (pathname === '/') return 'Companies'
  const parts = pathname.split('/').filter(Boolean)
  return parts
    .map((p, index) => {
      if (parts[0] === 'companies' && index === 1) {
        if (crumb) return crumb
        if (isOpaqueId(p)) return 'Company'
      }
      if (isOpaqueId(p)) return crumb || 'Detail'
      return p
        .replace(/-/g, ' ')
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    })
    .join(' › ')
}

function SidebarContent({ user, initials, activeStatus, onListPage, onNavigate, onLogout }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 px-4 pt-5 pb-4 border-b border-white/[0.08]">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[var(--crm-accent)] to-[#006f88] text-white text-sm font-bold flex items-center justify-center shadow-[0_8px_20px_rgba(0,163,196,0.28)]">
            IC
          </div>
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--crm-accent)]">Platform</p>
            <p className="text-sm font-semibold text-white truncate">Investigators CRM</p>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500 leading-relaxed">
          Internal ops — manage every investigation company.
        </p>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <p className="px-3 mb-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">Companies</p>
        {NAV.map((item) => {
          const selected =
            onListPage &&
            ((item.status === '' && !activeStatus) || item.status === activeStatus)

          return (
            <Link
              key={item.id}
              to={item.to}
              onClick={onNavigate}
              className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                selected
                  ? 'bg-[rgba(0,163,196,0.16)] text-white shadow-[inset_3px_0_0_0_var(--crm-accent)]'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
              }`}
            >
              <span className={selected ? 'text-[var(--crm-accent)]' : 'text-slate-500 group-hover:text-slate-300'}>
                <NavIcon name={item.icon} />
              </span>
              <span className="font-medium">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="shrink-0 sticky bottom-0 border-t border-white/[0.08] bg-[#151c26]/95 backdrop-blur p-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-slate-700 text-slate-100 text-xs font-semibold flex items-center justify-center">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-100 truncate">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-[11px] text-slate-500 truncate">Platform admin</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
        >
          Sign out
        </button>
      </div>
    </div>
  )
}

function LayoutShell() {
  const { user, logout } = useAuth()
  const { crumb } = usePageMeta()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [mobileNav, setMobileNav] = useState(false)

  const onListPage = location.pathname === '/'
  const activeStatus = onListPage ? searchParams.get('status') || '' : null
  const crumbs = useMemo(
    () => breadcrumb(location.pathname, crumb),
    [location.pathname, crumb]
  )

  const initials = useMemo(() => {
    const a = (user?.firstName || '').charAt(0)
    const b = (user?.lastName || '').charAt(0)
    return `${a}${b}`.toUpperCase() || 'P'
  }, [user])

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <div
      className="h-[100dvh] overflow-hidden flex bg-[var(--crm-bg)] text-[var(--crm-text)]"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <aside className="hidden md:flex h-full w-[260px] shrink-0 flex-col overflow-hidden text-slate-200 bg-[linear-gradient(180deg,#121821_0%,#1b2430_48%,#151c26_100%)] border-r border-black/20">
        <SidebarContent
          user={user}
          initials={initials}
          activeStatus={activeStatus || ''}
          onListPage={onListPage}
          onNavigate={() => {}}
          onLogout={handleLogout}
        />
      </aside>

      <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden">
        <header className="z-20 min-h-14 shrink-0 border-b border-[var(--crm-border)] bg-white/95 backdrop-blur-md flex items-center gap-3 px-3 md:px-5">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--crm-muted)]">Platform admin</p>
            <p className="text-[15px] md:text-sm font-semibold truncate">{crumbs}</p>
          </div>
        </header>

        {mobileNav && (
          <div className="md:hidden fixed inset-0 z-40">
            <button
              type="button"
              className="absolute inset-0 bg-black/40"
              aria-label="Close navigation"
              onClick={() => setMobileNav(false)}
            />
            <div className="absolute inset-y-0 left-0 w-[min(18rem,88vw)] text-slate-200 bg-[linear-gradient(180deg,#121821_0%,#1b2430_48%,#151c26_100%)] shadow-xl overflow-hidden">
              <SidebarContent
                user={user}
                initials={initials}
                activeStatus={activeStatus || ''}
                onListPage={onListPage}
                onNavigate={() => setMobileNav(false)}
                onLogout={handleLogout}
              />
            </div>
          </div>
        )}

        <main className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0">
          <div className="max-w-[1200px] mx-auto px-4 md:px-6 py-5 md:py-6">
            <Outlet />
          </div>
        </main>

        <MobileTabBar moreActive={mobileNav} onMore={() => setMobileNav(true)} />
      </div>
    </div>
  )
}

export default function Layout() {
  return (
    <PageMetaProvider>
      <LayoutShell />
    </PageMetaProvider>
  )
}
