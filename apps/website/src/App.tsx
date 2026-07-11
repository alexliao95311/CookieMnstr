import { Link, Route, Routes } from 'react-router-dom'
import { HomePage } from './pages/HomePage'
import { RankingsPage } from './pages/RankingsPage'
import { WebsiteProfilePage } from './pages/WebsiteProfilePage'
import { MethodologyPage } from './pages/MethodologyPage'
import { ExtensionPage } from './pages/ExtensionPage'

function NavBar() {
  return (
    <nav className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
        <Link to="/" className="text-lg font-semibold text-neutral-900">
        CookieMnstr
      </Link>
      <div className="flex gap-6 text-sm text-neutral-600">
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
  )
}

function App() {
  return (
    <div className="min-h-screen bg-white">
      <NavBar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/rankings" element={<RankingsPage />} />
        <Route path="/websites/:domain" element={<WebsiteProfilePage />} />
        <Route path="/methodology" element={<MethodologyPage />} />
        <Route path="/extension" element={<ExtensionPage />} />
      </Routes>
    </div>
  )
}

export default App
