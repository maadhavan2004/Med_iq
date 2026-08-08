import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { api } from '../services/api'

interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: string
  roles?: Array<{ id: string; name: string; permissions: string[] }>
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isLoading: boolean
  isAuthenticated: boolean
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string, _remember?: boolean) => Promise<void>
  logout: () => void
  refresh: () => Promise<void>
  register: (data: { email: string; password: string; firstName: string; lastName: string; roleId?: string; organizationName?: string }) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: localStorage.getItem('accessToken'),
    refreshToken: localStorage.getItem('refreshToken'),
    isLoading: true,
    isAuthenticated: false,
  })

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('accessToken')
      const refresh = localStorage.getItem('refreshToken')
      if (token && refresh) {
        try {
          const { data } = await api.get('/auth/me')
          setState({
            user: data.user,
            accessToken: token,
            refreshToken: refresh,
            isLoading: false,
            isAuthenticated: true,
          })
        } catch {
          await refreshToken()
        }
      } else {
        setState((s) => ({ ...s, isLoading: false }))
      }
    }
    initAuth()
  }, [])

  const refreshToken = async () => {
    const refresh = localStorage.getItem('refreshToken')
    if (!refresh) {
      setState({
        user: null,
        accessToken: null,
        refreshToken: null,
        isLoading: false,
        isAuthenticated: false,
      })
      return
    }
    try {
      const { data } = await api.post('/auth/refresh', { refreshToken: refresh })
      localStorage.setItem('accessToken', data.accessToken)
      const { data: me } = await api.get('/auth/me')
      setState({
        user: me.user,
        accessToken: data.accessToken,
        refreshToken: refresh,
        isLoading: false,
        isAuthenticated: true,
      })
    } catch {
      localStorage.removeItem('accessToken')
      localStorage.removeItem('refreshToken')
      setState({
        user: null,
        accessToken: null,
        refreshToken: null,
        isLoading: false,
        isAuthenticated: false,
      })
    }
  }

  const login = async (email: string, password: string, _remember?: boolean) => {
    const { data } = await api.post('/auth/login', { email, password })
    localStorage.setItem('accessToken', data.accessToken)
    localStorage.setItem('refreshToken', data.refreshToken)
    let user = data.user
    try {
      const { data: me } = await api.get('/auth/me')
      user = me.user
    } catch {
      // use login response user if /me fails
    }
    setState({
      user,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      isLoading: false,
      isAuthenticated: true,
    })
  }

  const logout = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    setState({
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,
      isAuthenticated: false,
    })
  }

  const register = async (data: { email: string; password: string; firstName: string; lastName: string; roleId?: string; organizationName?: string }) => {
    await api.post('/auth/register', data)
  }

  return (
    <AuthContext.Provider value={{ ...state, login, logout, refresh: refreshToken, register }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
