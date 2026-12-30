import api from './api'

export const githubService = {
  getProfile: (username, refresh = false) =>
    api.get(`/github/${username}${refresh ? '?refresh=true' : ''}`),
  getRepos: (username, params = {}) => api.get(`/github/${username}/repos`, { params }),
  getStats: (username) => api.get(`/github/${username}/stats`),
}
