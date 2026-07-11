import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { HomePage } from './pages/HomePage'
import { RankingsPage } from './pages/RankingsPage'
import { WebsiteProfilePage } from './pages/WebsiteProfilePage'
import { MethodologyPage } from './pages/MethodologyPage'
import { ExtensionPage } from './pages/ExtensionPage'

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/rankings" element={<RankingsPage />} />
        <Route path="/websites/:domain" element={<WebsiteProfilePage />} />
        <Route path="/methodology" element={<MethodologyPage />} />
        <Route path="/extension" element={<ExtensionPage />} />
      </Route>
    </Routes>
  )
}

export default App
