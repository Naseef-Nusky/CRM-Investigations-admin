import { Link, useLocation, useSearchParams } from 'react-router-dom'

function TabIcon({ name }) {
  const common = 'w-6 h-6'
  switch (name) {
    case 'all':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M4 4h7v7H4V4zm9 0h7v7h-7V4zM4 13h7v7H4v-7zm9 0h7v7h-7v-7z" />
        </svg>
      )
    case 'trial':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l2.5 1.5" />
        </svg>
      )
    case 'active':
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="8" />
          <path d="M8.5 12.5l2.2 2.2 4.8-5" />
        </svg>
      )
    default:
      return (
        <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="6" cy="12" r="1.5" fill="currentColor" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" />
          <circle cx="18" cy="12" r="1.5" fill="currentColor" />
        </svg>
      )
  }
}

const TABS = [
  { id: 'all', label: 'All', to: '/', status: '', icon: 'all' },
  { id: 'trial', label: 'Trials', to: '/?status=TRIAL', status: 'TRIAL', icon: 'trial' },
  { id: 'active', label: 'Active', to: '/?status=ACTIVE', status: 'ACTIVE', icon: 'active' },
]

export default function MobileTabBar({ moreActive, onMore }) {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const onListPage = location.pathname === '/'
  const activeStatus = onListPage ? searchParams.get('status') || '' : null

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--crm-border)] bg-white/95 backdrop-blur-md"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid grid-cols-4 h-[3.75rem]">
        {TABS.map((tab) => {
          const selected =
            onListPage &&
            ((tab.status === '' && !activeStatus) || tab.status === activeStatus)
          return (
            <Link
              key={tab.id}
              to={tab.to}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                selected ? 'text-[var(--crm-accent-strong)]' : 'text-[var(--crm-muted)]'
              }`}
            >
              <TabIcon name={tab.icon} />
              <span>{tab.label}</span>
            </Link>
          )
        })}
        <button
          type="button"
          onClick={onMore}
          className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
            moreActive ? 'text-[var(--crm-accent-strong)]' : 'text-[var(--crm-muted)]'
          }`}
        >
          <TabIcon name="more" />
          <span>More</span>
        </button>
      </div>
    </nav>
  )
}
