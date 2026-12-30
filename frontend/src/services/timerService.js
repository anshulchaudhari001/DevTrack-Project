import api from './api'

export const timerService = {
  getHistory: (params = {}) => api.get('/timer/history', { params }),
  getToday: () => api.get('/timer/today'),
  getWeek: () => api.get('/timer/week'),
  start: (description, taskId) => api.post('/timer/start', { description, taskId }),
  stop: (sessionId) => api.post('/timer/stop', { sessionId }),
  getStatus: () => api.get('/timer/status'),
  delete: (id) => api.delete(`/timer/${id}`),
}
