import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import * as auth from '../services/auth/authService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    auth.restoreSession().then((u) => { setUser(u); setLoading(false) })
  }, [])

  const login = useCallback(async (username, secret, role) => {
    const u = await auth.login(username, secret, role)
    setUser(u)
    return u
  }, [])
  const logout = useCallback(() => { setUser(null); return auth.logout() }, [])

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
