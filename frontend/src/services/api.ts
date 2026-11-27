import axios from 'axios'

export const api = axios.create({
  // In development, use Vite's proxy so the browser sees a same-origin request.
  // This also works when Vite selects a different port (for example 5174).
  baseURL: import.meta.env.DEV ? '/api/v1' : (import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1'),
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('boutique_token')
  if (token) config.headers.Authorization = ['Bearer', token].join(' ')
  return config
})
