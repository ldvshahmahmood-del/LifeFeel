import './artifactShim'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './contexts/AuthContext'
import { PrefsProvider } from './contexts/PrefsContext'
import { startAutoSync } from './offline'
import { registerServiceWorker } from './offline/registerSW'
import './styles/index.css'

registerServiceWorker()
startAutoSync()

// The sandboxed artifact build cannot use URL paths, so it keeps the current page in memory instead.
const Router = import.meta.env.VITE_ARTIFACT_BUILD === '1' ? MemoryRouter : BrowserRouter

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Router>
      <AuthProvider>
        <PrefsProvider>
          <App />
        </PrefsProvider>
      </AuthProvider>
    </Router>
  </StrictMode>,
)
