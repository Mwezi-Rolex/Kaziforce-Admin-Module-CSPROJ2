import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { PERMISSIONS, ROLE_LABEL, can } from '../../lib/permissions'
import { BRAND, BRAND_INITIAL } from '../brand'
import { useSession } from '../SessionContext'

type NavEntry = { to: string; label: string; permission?: string }

// Console shell (D-104: Figma Make's rail glyphs, slogans and demo card are
// removed in favour of the plain labels). System Settings stays a header
// control, shown only to operators holding settings.manage (CON-SET-001;
// RESTYLE_GUIDE §5.2). The route and its SettingsGate are unchanged.
const NAV: NavEntry[] = [
  { to: '/console/dashboard', label: 'Dashboard Analytics' },
  { to: '/console/users', label: 'User Control Centre', permission: PERMISSIONS.usersView },
  { to: '/console/queue', label: 'Moderation Queue', permission: PERMISSIONS.auditView },
  { to: '/console/audit', label: 'Audit Explorer', permission: PERMISSIONS.auditView },
]

const TITLES = {
  '/console/dashboard': 'Dashboard Analytics',
  '/console/users': 'User Control Centre',
  '/console/queue': 'Moderation Queue',
  '/console/audit': 'Audit Explorer',
  '/console/settings': 'System Settings',
} satisfies Record<string, string>

export function ConsoleLayout() {
  const { user, logout } = useSession()
  const navigate = useNavigate()
  const location = useLocation()

  if (!user) return null

  // SAFETY: the router only mounts this layout under /console/*; unknown paths fall back below.
  const pageTitle = TITLES[location.pathname as keyof typeof TITLES] ?? 'Workspace'
  const isSettings = location.pathname === '/console/settings'

  return (
    <div className="kz-console">
      <a
        href="#console-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-[#d1f77b] focus:px-3 focus:py-2 focus:text-sm focus:text-[#103e32]"
      >
        Skip to content
      </a>

      {/* ---- Rail ---------------------------------------------------------- */}
      <aside className="kz-rail">
        <div className="kz-rail-brand">
          <span className="kz-rail-logo" aria-hidden="true">
            {BRAND_INITIAL}
          </span>
          <span className="kz-rail-brand-name">{BRAND}</span>
          <span className="kz-rail-brand-sub">Governance console</span>
        </div>

        <p className="kz-rail-label">Workspace</p>
        <nav className="kz-rail-nav" aria-label="Console">
          {NAV.flatMap((entry) =>
            !entry.permission || can(user.permissions, entry.permission) ? (
              <NavLink
                key={entry.to}
                to={entry.to}
                className={({ isActive }) => `kz-rail-item ${isActive ? 'kz-rail-active' : ''}`}
              >
                <span>{entry.label}</span>
              </NavLink>
            ) : (
              []
            ),
          )}
        </nav>

        <div className="kz-rail-foot">
          <div className="kz-rail-operator">
            <span className="kz-rail-avatar" aria-hidden="true">
              {user.fullName.slice(0, 2).toUpperCase()}
            </span>
            <div className="kz-rail-operator-meta">
              <p className="kz-rail-operator-name">{user.fullName}</p>
              <p className="kz-rail-operator-role">{ROLE_LABEL[user.role]}</p>
            </div>
            <button
              type="button"
              className="kz-rail-signout"
              onClick={async () => {
                await logout()
                navigate('/login')
              }}
            >
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* ---- Main ---------------------------------------------------------- */}
      <div className="kz-main">
        <header className="kz-header">
          <nav className="kz-breadcrumb" aria-label="Breadcrumb">
            <span>Workspace</span>
            <span aria-hidden="true" className="kz-breadcrumb-sep">
              /
            </span>
            <span aria-current="page">{pageTitle}</span>
          </nav>
          <div className="kz-header-meta">
            <span className="kz-role-chip">{ROLE_LABEL[user.role]}</span>
            {can(user.permissions, PERMISSIONS.settingsManage) && (
              <Link
                to="/console/settings"
                className={`kz-header-settings ${isSettings ? 'kz-header-settings-active' : ''}`}
              >
                System Settings
              </Link>
            )}
          </div>
        </header>
        <main id="console-content" className="kz-content">
          <Outlet />
        </main>
        <footer className="kz-console-footer">
          <p className="kz-console-footer-right">All times UTC</p>
        </footer>
      </div>
    </div>
  )
}
