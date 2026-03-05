import { create } from 'zustand'

interface AuthState {
  user: any | null
  token: string | null
  isAuthenticated: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  setUser: (user: any) => void
  setToken: (token: string) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: typeof window !== 'undefined' ? localStorage.getItem('token') : null,
  isAuthenticated: false,
  
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  
  setToken: (token) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token)
    }
    set({ token, isAuthenticated: !!token })
  },
  
  login: async (username: string, password: string) => {
    try {
      const { authAPI } = await import('./api')
      const response = await authAPI.login(username, password)
      const { access_token, token_type } = response.data
      
      // Fetch user info
      const userResponse = await authAPI.getCurrentUser()
      
      set({
        user: userResponse.data,
        token: access_token,
        isAuthenticated: true,
      })
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', access_token)
      }
    } catch (error) {
      console.error('Login failed:', error)
      throw error
    }
  },
  
  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token')
    }
    set({ user: null, token: null, isAuthenticated: false })
  },
}))

interface AlertState {
  alerts: any[]
  criticalAlerts: any[]
  unresolvedCount: number
  setAlerts: (alerts: any[]) => void
  addAlert: (alert: any) => void
  updateAlert: (alertId: number, alert: any) => void
}

export const useAlertStore = create<AlertState>((set) => ({
  alerts: [],
  criticalAlerts: [],
  unresolvedCount: 0,
  
  setAlerts: (alerts) => {
    set({
      alerts,
      unresolvedCount: alerts.filter(a => !a.is_resolved).length,
    })
  },
  
  addAlert: (alert) => set((state) => ({
    alerts: [alert, ...state.alerts],
    unresolvedCount: alert.is_resolved ? state.unresolvedCount : state.unresolvedCount + 1,
  })),
  
  updateAlert: (alertId, alert) => set((state) => {
    const updated = state.alerts.map(a => a.id === alertId ? alert : a)
    return {
      alerts: updated,
      unresolvedCount: updated.filter(a => !a.is_resolved).length,
    }
  }),
}))
