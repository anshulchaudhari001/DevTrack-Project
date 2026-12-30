import axios from 'axios'
const api = axios.create({ baseURL: '/api', headers: { 'X-DevTrack': 'web' }, timeout: 75000 })
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      error.config?.url !== '/auth/me' &&
      location.pathname.startsWith('/dashboard')
    ) {
      localStorage.removeItem('dt-signed-in')
      location.replace('/login')
    }
    return Promise.reject(error)
  }
)
export default api
