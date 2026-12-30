import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { repository } from '../repositories'
import { defaultPrefs } from '../database/seed'
import { useAuth } from './AuthContext'

const PrefsContext = createContext(null)

// Loads the signed-in user's accessibility preferences and mirrors them onto <html>
// as data attributes, which the CSS in styles/index.css reacts to.
export function PrefsProvider({ children }) {
  const { user } = useAuth()
  const [prefs, setPrefs] = useState(defaultPrefs)

  useEffect(() => {
    if (!user) { setPrefs(defaultPrefs); return }
    repository.getPrefs(user.id).then((p) => setPrefs({ ...defaultPrefs, ...p })).catch(() => {})
  }, [user])

  useEffect(() => {
    const el = document.documentElement
    el.dataset.reducedMotion = String(prefs.reducedMotion)
    el.dataset.contrast = prefs.highContrast ? 'high' : 'normal'
    el.style.fontSize = prefs.largeText ? '22px' : ''
  }, [prefs])

  const update = useCallback((patch) => {
    setPrefs((cur) => {
      const next = { ...cur, ...patch }
      if (user) repository.savePrefs(user.id, next).catch(() => {}) // offline: preference still applies on this screen
      return next
    })
  }, [user])

  return <PrefsContext.Provider value={{ prefs, update }}>{children}</PrefsContext.Provider>
}

export const usePrefs = () => useContext(PrefsContext)
