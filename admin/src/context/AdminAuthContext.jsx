import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { clearTokens, setTokens } from '../api'

const AdminAuthContext = createContext(null)
const STAFF_ROLES = ['KUTUBXONACHI', 'ADMIN', 'SUPER_ADMIN', 'DEVELOPER']

export function AdminAuthProvider({ children }) {
  const [user, setUserState] = useState(null)
  const [loading, setLoading] = useState(true)

  const setUser = useCallback((nextUser) => {
    // Only staff accounts may hold a session in this panel.
    if (nextUser && !STAFF_ROLES.includes(nextUser.role)) {
      clearTokens()
      setUserState(null)
      return
    }
    if (nextUser) localStorage.setItem('library_admin_user', JSON.stringify(nextUser))
    else localStorage.removeItem('library_admin_user')
    setUserState(nextUser)
  }, [])

  const logout = useCallback(() => {
    clearTokens()
    setUserState(null)
  }, [])

  useEffect(() => {
    let cancelled = false

    const bootstrap = async () => {
      const access = localStorage.getItem('library_admin_access_token')
      const refresh = localStorage.getItem('library_admin_refresh_token')
      if (!access && !refresh) {
        if (!cancelled) setLoading(false)
        return
      }

      try {
        const res = await api.get('/auth/me/')
        if (!cancelled) setUser(res.data)
      } catch {
        if (!cancelled) logout()
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    bootstrap()
    window.addEventListener('auth:logout', logout)
    return () => {
      cancelled = true
      window.removeEventListener('auth:logout', logout)
    }
  }, [logout, setUser])

  const login = useCallback(async (identifier, password) => {
    const res = await api.post('/auth/admin-login/', { email: identifier, password })
    setTokens(res.data.access, res.data.refresh)
    setUser(res.data.user)
    return res.data.user
  }, [setUser])

  const value = useMemo(() => ({ user, setUser, login, logout, loading }), [user, loading, login, logout, setUser])

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}

export function useAdminAuth() {
  return useContext(AdminAuthContext)
}
