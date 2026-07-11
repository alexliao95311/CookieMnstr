import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { DomainSearch } from './DomainSearch'
import { ThemeToggle } from './ThemeToggle'

const PAGE_PADDING = 'px-6 py-12 sm:px-10 lg:px-14'

export const pageClass = `w-full ${PAGE_PADDING}`

const NAV_LINK =
  'relative px-2 py-1 text-sm font-medium text-muted transition hover:text-imperial'
const NAV_ACTIVE =
  'text-imperial after:absolute after:-bottom-[21px] after:left-2 after:right-2 after:h-0.5 after:rounded-full after:bg-golden'

export function Layout() {
  const location = useLocation()
  const showHeaderSearch = location.pathname !== '/'

  return (
    <div className="min-h-screen w-full bg-page text-ink">
      <header className="sticky top-0 z-50 w-full border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="flex w-full items-center justify-between gap-6 px-6 py-3.5 sm:px-10 lg:px-14 lg:py-4">
          <Link to="/" className="flex shrink-0 items-center gap-3">
            <img src="/logo.png" alt="" className="h-10 w-10 object-contain" />
            <span className="hidden text-lg font-semibold tracking-tight sm:inline">
              <span className="text-imperial">Cookie</span>
              <span className="text-golden">Mnstr</span>
            </span>
          </Link>

          <nav className="hidden flex-1 items-center justify-center gap-12 md:flex" aria-label="Main">
            <NavLink to="/" end className={({ isActive }) => `${NAV_LINK} ${isActive ? NAV_ACTIVE : ''}`}>
              Dashboard
            </NavLink>
            <NavLink to="/rankings" className={({ isActive }) => `${NAV_LINK} ${isActive ? NAV_ACTIVE : ''}`}>
              Rankings
            </NavLink>
            <NavLink to="/methodology" className={({ isActive }) => `${NAV_LINK} ${isActive ? NAV_ACTIVE : ''}`}>
              How It Works
            </NavLink>
            <NavLink to="/extension" className={({ isActive }) => `${NAV_LINK} ${isActive ? NAV_ACTIVE : ''}`}>
              Extension
            </NavLink>
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <ThemeToggle />
            <Link
              to="/extension"
              className="hidden rounded-lg border border-imperial/20 px-4 py-1.5 text-sm font-medium text-imperial transition hover:border-imperial/40 hover:bg-surface lg:inline-flex"
            >
              Get Extension
            </Link>
          </div>
        </div>

        {showHeaderSearch && (
          <div className="w-full border-t border-border/60 bg-surface/40 px-6 py-2.5 sm:px-10 lg:px-14">
            <div className="mx-auto max-w-2xl">
              <DomainSearch compact />
            </div>
          </div>
        )}

        <nav
          className="flex w-full justify-start gap-8 overflow-x-auto border-t border-border/60 px-6 py-2.5 md:hidden sm:px-10"
          aria-label="Mobile"
        >
          <NavLink to="/" end className={({ isActive }) => `${NAV_LINK} ${isActive ? 'text-imperial' : ''}`}>
            Dashboard
          </NavLink>
          <NavLink to="/rankings" className={({ isActive }) => `${NAV_LINK} ${isActive ? 'text-imperial' : ''}`}>
            Rankings
          </NavLink>
          <NavLink to="/methodology" className={({ isActive }) => `${NAV_LINK} ${isActive ? 'text-imperial' : ''}`}>
            How It Works
          </NavLink>
          <NavLink to="/extension" className={({ isActive }) => `${NAV_LINK} ${isActive ? 'text-imperial' : ''}`}>
            Extension
          </NavLink>
        </nav>
      </header>

      <main className="w-full">
        <Outlet />
      </main>

      <footer className="mt-20 w-full border-t border-border">
        <div className="flex w-full flex-col gap-2 px-6 py-8 text-sm text-muted sm:px-10 sm:flex-row sm:items-center sm:justify-between lg:px-14">
          <p>Privacy signals, not legal advice.</p>
          <p className="text-ink/40">© {new Date().getFullYear()} CookieMnstr</p>
        </div>
      </footer>
    </div>
  )
}
