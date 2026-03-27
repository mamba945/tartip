import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  School,
  BookOpen,
  DoorOpen,
  CalendarDays,
  RefreshCw,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Главная', Icon: LayoutDashboard },
  { to: '/teachers', label: 'Учителя', Icon: Users },
  { to: '/classes', label: 'Классы', Icon: School },
  { to: '/subjects', label: 'Предметы', Icon: BookOpen },
  { to: '/rooms', label: 'Кабинеты', Icon: DoorOpen },
  { to: '/schedule', label: 'Расписание', Icon: CalendarDays },
  { to: '/substitutions', label: 'Замены', Icon: RefreshCw },
] as const

export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  function closeSidebar() {
    setSidebarOpen(false)
  }

  const initials = user?.full_name
    ? user.full_name
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
    : '??'

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--bg-primary)' }}>
      {/* Sidebar backdrop (mobile only) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30"
          style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(2px)' }}
          onClick={closeSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`w-56 flex flex-col shrink-0 sidebar-mobile${sidebarOpen ? ' sidebar-open' : ''}`}
        style={{
          background: 'var(--sidebar-bg)',
          borderRight: '1px solid var(--border-subtle)',
          borderRadius: 0,
        }}
      >
        {/* Logo */}
        <div
          className="px-5 pt-6 pb-5"
          style={{ borderBottom: '1px solid var(--border-subtle)' }}
        >
          <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ color: 'var(--text-primary)' }}
            >
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            <span
              className="text-lg font-bold tracking-tight"
              style={{ color: 'var(--text-primary)', letterSpacing: '-0.02em' }}
            >
              Tartip
            </span>
          </div>
          <button
            className="mobile-topbar p-1.5 rounded"
            style={{ color: 'var(--text-muted)', display: 'none' }}
            onClick={closeSidebar}
            aria-label="Закрыть меню"
          >
            <X size={16} />
          </button>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-0.5">
          <p
            className="text-xs font-semibold uppercase tracking-widest px-3 mb-3"
            style={{ color: 'var(--text-muted)' }}
          >
            Меню
          </p>
          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={closeSidebar}
              className="flex items-center gap-3 px-3 py-2 text-sm font-medium transition-all duration-150"
              style={({ isActive }) =>
                isActive
                  ? {
                      background: 'var(--accent)',
                      color: '#FFFFFF',
                      borderRadius: '4px',
                    }
                  : {
                      color: 'var(--text-muted)',
                      borderRadius: '4px',
                    }
              }
              onMouseEnter={(e) => {
                const el = e.currentTarget
                if (el.style.background !== 'var(--accent)') {
                  el.style.background = 'rgba(255,255,255,0.04)'
                  el.style.color = 'var(--text-secondary)'
                }
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget
                if (el.style.background !== 'var(--accent)') {
                  el.style.background = 'transparent'
                  el.style.color = 'var(--text-muted)'
                }
              }}
            >
              {({ isActive }) => (
                <>
                  <span style={{ color: isActive ? '#FFFFFF' : 'inherit' }}>
                    <Icon size={15} strokeWidth={1.75} />
                  </span>
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User + Logout */}
        <div
          className="px-3 py-4"
          style={{ borderTop: '1px solid var(--border-subtle)' }}
        >
          {/* User info */}
          <div
            className="flex items-center gap-3 px-3 py-2.5 mb-2"
            style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', borderRadius: '4px' }}
          >
            <div
              className="w-7 h-7 flex items-center justify-center text-xs font-bold shrink-0"
              style={{
                background: 'rgba(91,106,208,0.15)',
                color: 'var(--accent)',
                border: '1px solid rgba(91,106,208,0.2)',
                borderRadius: '4px',
              }}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <p
                className="text-xs font-medium truncate"
                style={{ color: 'var(--text-primary)' }}
              >
                {user?.full_name ?? 'Пользователь'}
              </p>
              <p
                className="text-xs truncate"
                style={{ color: 'var(--text-muted)' }}
              >
                Завуч
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm transition-all duration-150"
            style={{ color: 'var(--text-muted)', borderRadius: '4px' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(239,68,68,0.06)'
              e.currentTarget.style.color = '#f87171'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent'
              e.currentTarget.style.color = 'var(--text-muted)'
            }}
          >
            <LogOut size={16} />
            <span>Выйти</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main
        className="flex-1 overflow-auto main-content-mobile"
        style={{ background: 'var(--bg-primary)' }}
      >
        {/* Mobile top bar */}
        <div
          className="mobile-topbar fixed top-0 left-0 right-0 z-20 h-14 items-center justify-between px-4"
          style={{
            background: 'var(--sidebar-bg)',
            borderBottom: '1px solid var(--border-subtle)',
            display: 'none',
          }}
        >
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded"
            style={{ color: 'var(--text-secondary)' }}
            aria-label="Открыть меню"
          >
            <Menu size={20} />
          </button>
          <span
            className="text-base font-bold tracking-tight"
            style={{ color: 'var(--text-primary)', letterSpacing: '-0.02em' }}
          >
            Tartip
          </span>
          <div className="w-9" />
        </div>

        <Outlet />
      </main>
    </div>
  )
}
