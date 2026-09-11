import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import api, { clearTokens, setTokens } from '../api'

const AuthContext = createContext(null)
const STAFF_ROLES = ['KUTUBXONACHI', 'ADMIN', 'SUPER_ADMIN', 'DEVELOPER']

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null)
  const [loading, setLoading] = useState(true)

  const setUser = useCallback((nextUser) => {
    // Staff accounts belong to /admin/, never to the public site.
    if (nextUser && STAFF_ROLES.includes(nextUser.role)) {
      clearTokens()
      setUserState(null)
      return
    }
    if (nextUser) localStorage.setItem('library_user', JSON.stringify(nextUser))
    else localStorage.removeItem('library_user')
    setUserState(nextUser)
  }, [])

  const logout = useCallback(() => {
    clearTokens()
    setUserState(null)
  }, [])

  useEffect(() => {
    let cancelled = false

    const bootstrap = async () => {
      const access = localStorage.getItem('library_access_token')
      const refresh = localStorage.getItem('library_refresh_token')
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

  const login = useCallback(async (email, password) => {
    const res = await api.post('/auth/login/', { email, password })
    setTokens(res.data.access, res.data.refresh)
    setUser(res.data.user)
    return res.data.user
  }, [setUser])

  const loginWithHemisStudent = useCallback(async (university, login, password) => {
    const res = await api.post('/auth/hemis/student-login/', { university, login, password })
    setTokens(res.data.access, res.data.refresh)
    setUser(res.data.user)
    return res.data.user
  }, [setUser])

  const register = useCallback(async (payload) => {
    const form = new FormData()
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') form.append(key, value)
    })
    await api.post('/auth/register/', form, { headers: { 'Content-Type': 'multipart/form-data' } })
    return login(payload.email, payload.password)
  }, [login])

  const refreshProfile = useCallback(async () => {
    const res = await api.get('/auth/profile/')
    setUser(res.data)
    return res.data
  }, [setUser])

  const value = useMemo(() => ({
    user,
    login,
    loginWithHemisStudent,
    register,
    logout,
    loading,
    setUser,
    refreshProfile,
  }), [user, loading, login, loginWithHemisStudent, register, logout, setUser, refreshProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
