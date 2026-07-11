import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AnalysisPage } from './AnalysisPage'
import '../index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AnalysisPage />
  </StrictMode>,
)
