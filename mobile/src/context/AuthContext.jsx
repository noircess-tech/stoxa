import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { login, logout, getStoredToken, changePassword as apiChangePassword } from '../services/apiClient.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadSession = useCallback(async () => {
    try {
      const token = await getStoredToken()
      if (token) {
        setUser({ token, authenticated: true })
      }
    } catch {}
    finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSession()
  }, [loadSession])

  const doLogin = useCallback(async (identifier, password) => {
    setError(null)
    const data = await login(identifier, password)
    setUser({ ...data, authenticated: true, identifier })
    return data
  }, [])

  const doChangePassword = useCallback(async ({ currentPassword, password }) => {
    setError(null)
    return await apiChangePassword({ currentPassword, password })
  }, [])

  const doLogout = useCallback(async () => {
    await logout()
    setUser(null)
    setError(null)
  }, [logout])

  const value = {
    user,
    loading,
    error,
    setError,
    login: doLogin,
    changePassword: doChangePassword,
    logout: doLogout,
    isAuthenticated: Boolean(user?.authenticated),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
