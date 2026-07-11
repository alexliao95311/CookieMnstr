import { Link, Outlet } from 'react-router-dom'

export function Layout() {
  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="border-b border-neutral-200 bg-white">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6" aria-label="Main">
          <Link to="/" className="text-lg font-semibold">
            CookieMnstr
          </Link>
          <div className="flex flex-wrap gap-4 text-sm text-neutral-600">
            <Link to="/rankings" className="hover:text-neutral-900">
              Rankings
            </Link>
            <Link to="/methodology" className="hover:text-neutral-900">
              Methodology
            </Link>
            <Link to="/extension" className="hover:text-neutral-900">
              Extension
            </Link>
          </div>
        </nav>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="border-t border-neutral-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-neutral-500 sm:px-6">
          CookieMnstr surfaces evidence-backed privacy signals. Findings are not legal conclusions.
        </div>
      </footer>
    </div>
  )
}
