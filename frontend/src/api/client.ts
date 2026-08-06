import axios from 'axios'

import { useAuthStore } from '../stores/authStore'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api',
  timeout: 15_000,
})

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && useAuthStore.getState().accessToken) {
      sessionStorage.setItem(
        'collabcad-session-message',
        'Your session expired. Log in again to continue.',
      )
      useAuthStore.getState().clearSession()
    }
    return Promise.reject(error)
  },
)
