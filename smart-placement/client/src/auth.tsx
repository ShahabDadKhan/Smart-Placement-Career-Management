import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import type { User } from './types'

type AuthState = {
  user: User | null
  loading: boolean
  setSession: (token: string, user: User) => void
  logout: () => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('spcms_token')
    if (!token) {
      setLoading(false)
      return
    }
    api<{ user: User }>('/api/auth/me')
      .then((result) => setUser(result.user))
      .catch(() => localStorage.removeItem('spcms_token'))
      .finally(() => setLoading(false))
  }, [])

  function setSession(token: string, next: User) {
    localStorage.setItem('spcms_token', token)
    setUser(next)
  }

  function logout() {
    localStorage.removeItem('spcms_token')
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, loading, setSession, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider is missing')
  return value
}
