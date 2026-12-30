import { AuthContext } from './useAuth'
import { useState, useEffect } from 'react'
import { toast } from 'react-toastify'
import api from '../services/api'

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const sync = (e) => {
      if (e.key === 'dt-signed-in' || e.key === null) window.location.reload()
    }
    window.addEventListener('storage', sync)
    const checkAuth = async () => {
      localStorage.removeItem('token')
      const token = localStorage.getItem('dt-signed-in')
      if (token) {
        try {
          const response = await api.get('/auth/me')
          setUser(response.data)
        } catch (err) {
          console.error('Auth check failed:', err)
          if (err.response?.status === 401) localStorage.removeItem('dt-signed-in')
        }
      }
      setLoading(false)
    }

    checkAuth()
    return () => window.removeEventListener('storage', sync)
  }, [])
  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password })
      const { user } = response.data

      localStorage.setItem('dt-signed-in', String(Date.now()))
      setUser(user)

      toast.success('Login successful!')
      return { success: true }
    } catch (err) {
      const error = err.response?.data?.error || 'Login failed'
      toast.error(error)
      return { success: false, error }
    }
  }

  const register = async (name, email, password, githubUsername = '') => {
    try {
      const response = await api.post('/auth/register', {
        name,
        email,
        password,
        githubUsername,
      })
      const { user } = response.data

      localStorage.setItem('dt-signed-in', String(Date.now()))
      setUser(user)

      toast.success('Registration successful!')
      return { success: true }
    } catch (err) {
      const error = err.response?.data?.error || 'Registration failed'
      toast.error(error)
      return { success: false, error }
    }
  }

  const logout = async () => {
    try {
      await api.post('/auth/logout')
    } catch {
      toast.error('Could not sign out. Please retry.')
      return
    }
    localStorage.removeItem('dt-signed-in')
    setUser(null)
    toast.info('Logged out successfully')
  }

  const updateProfile = async (data) => {
    try {
      const response = await api.put('/auth/me', data)
      setUser(response.data.user)
      toast.success('Profile updated successfully!')
      return { success: true }
    } catch (err) {
      const error = err.response?.data?.error || 'Update failed'
      toast.error(error)
      return { success: false, error }
    }
  }

  const updatePassword = async (currentPassword, newPassword) => {
    try {
      await api.put('/auth/password', { currentPassword, newPassword })
      toast.success('Password updated successfully!')
      return { success: true }
    } catch (err) {
      const error = err.response?.data?.error || 'Password update failed'
      toast.error(error)
      return { success: false, error }
    }
  }

  const demo = async () => {
    try {
      const { data } = await api.post('/auth/demo')
      localStorage.setItem('dt-signed-in', String(Date.now()))
      setUser(data.user)
      return true
    } catch (err) {
      toast.error(err.response?.data?.error || 'Demo unavailable')
      return false
    }
  }
  const value = {
    demo,
    user,
    loading,
    login,
    register,
    logout,
    updateProfile,
    updatePassword,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
