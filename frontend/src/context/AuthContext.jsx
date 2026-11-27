import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, tokenStore } from '../lib/api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(tokenStore.get()))

  useEffect(() => {
    if (!tokenStore.get()) return
    api.get('/auth/me')
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    const onExpired = () => setUser(null)
    window.addEventListener('auth:expired', onExpired)
    return () => window.removeEventListener('auth:expired', onExpired)
  }, [])

  const finishAuth = (data) => {
    tokenStore.set(data.access_token)
    setUser(data.user)
  }

  const login = useCallback(async (email, password) => finishAuth(await api.post('/auth/login', { email, password })), [])
  const register = useCallback(async (name, email, password) => finishAuth(await api.post('/auth/register', { name, email, password })), [])
  const logout = useCallback(() => { tokenStore.clear(); setUser(null) }, [])

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>
}
