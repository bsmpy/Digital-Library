import axios from 'axios'
import { API_BASE_URL, apiUrl } from './config'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

let isRefreshing = false
let pendingRequests = []

function getAccessToken() { return localStorage.getItem('library_admin_access_token') }
function getRefreshToken() { return localStorage.getItem('library_admin_refresh_token') }
function setTokens(access, refresh) {
  if (access) localStorage.setItem('library_admin_access_token', access)
  if (refresh) localStorage.setItem('library_admin_refresh_token', refresh)
}
function clearTokens() {
  localStorage.removeItem('library_admin_access_token')
  localStorage.removeItem('library_admin_refresh_token')
  localStorage.removeItem('library_admin_user')
}
function isTokenError(error) {
  const data = error?.response?.data
  const text = typeof data === 'string' ? data : JSON.stringify(data || {})
  return error?.response?.status === 401 && (text.includes('token_not_valid') || text.includes('Given token') || text.includes('session_expired') || text.includes('Token is invalid'))
}
async function refreshAccessToken(refreshToken) {
  // A bare axios call: the api instance would re-enter this interceptor.
  const response = await axios.post(apiUrl('/auth/refresh/'), { refresh: refreshToken })
  const newAccess = response.data.access
  setTokens(newAccess, response.data.refresh || refreshToken)
  return newAccess
}

api.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  config.headers['Accept-Language'] = localStorage.getItem('library_admin_lang') || 'uz'
  return config
})

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config || {}
    const refreshToken = getRefreshToken()

    if (!error.response) return Promise.reject(new Error('Network error. Backend is unavailable.'))

    if (error.response.status !== 401 || originalRequest._retry || !refreshToken) {
      if (error.response.status === 401) {
        clearTokens()
        window.dispatchEvent(new CustomEvent('auth:logout'))
      }
      return Promise.reject(error)
    }

    originalRequest._retry = true
    if (isRefreshing) {
      return new Promise((resolve) => {
        pendingRequests.push((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`
          resolve(api(originalRequest))
        })
      })
    }

    isRefreshing = true
    try {
      const newAccess = await refreshAccessToken(refreshToken)
      pendingRequests.forEach((callback) => callback(newAccess))
      pendingRequests = []
      originalRequest.headers.Authorization = `Bearer ${newAccess}`
      return api(originalRequest)
    } catch (refreshError) {
      clearTokens()
      pendingRequests = []
      window.dispatchEvent(new CustomEvent('auth:logout'))
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  }
)

export function getAdminHomePath(role) {
  return role === 'KUTUBXONACHI' ? '/books' : '/dashboard'
}

export function extractErrorMessage(error, fallback = 'Something went wrong.') {
  if (isTokenError(error)) return 'Sessiya tugadi. Iltimos, qayta kiring.'
  if (error?.response?.status === 429) return 'Juda ko‘p urinish. Bir oz kutib, qayta urinib ko‘ring.'
  const data = error?.response?.data
  if (!data) return error?.message || fallback
  if (typeof data === 'string') return data
  if (data.detail) return data.detail
  if (data.message) return data.message
  if (data.error) return data.error
  if (data.non_field_errors?.length) return data.non_field_errors[0]
  const first = Object.values(data)[0]
  if (Array.isArray(first)) return first[0]
  if (typeof first === 'string') return first
  return fallback
}

export { clearTokens, setTokens, getAccessToken, getRefreshToken }
export default api
