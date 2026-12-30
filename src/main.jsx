import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './contexts/AuthContext'
import { PrefsProvider } from './contexts/PrefsContext'
import { startAutoSync } from './offline'
import { registerServiceWorker } from './offline/registerSW'
import './styles/index.css'

registerServiceWorker()
startAutoSync()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PrefsProvider>
          <App />
        </PrefsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
