import api from './api'

export const dashboardService = {
  getSummary: () => api.get('/dashboard/summary'),
  getAnalytics: (days = 7) => api.get(`/dashboard/analytics?days=${days}`),
  getActivity: (limit = 10) => api.get(`/dashboard/activity?limit=${limit}`),
}
