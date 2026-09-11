import axios from 'axios'
import { API_BASE_URL, apiUrl } from './config'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
})

let isRefreshing = false
let pendingRequests = []

function resolvePendingRequests(token) {
  pendingRequests.forEach((callback) => callback(token))
  pendingRequests = []
}
function getAccessToken() { return localStorage.getItem('library_access_token') }
function getRefreshToken() { return localStorage.getItem('library_refresh_token') }
function setTokens(access, refresh) {
  if (access) localStorage.setItem('library_access_token', access)
  if (refresh) localStorage.setItem('library_refresh_token', refresh)
}
function clearTokens() {
  localStorage.removeItem('library_access_token')
  localStorage.removeItem('library_refresh_token')
  localStorage.removeItem('library_user')
}
function isTokenError(error) {
  const data = error?.response?.data
  const text = typeof data === 'string' ? data : JSON.stringify(data || {})
  return error?.response?.status === 401 && (text.includes('token_not_valid') || text.includes('Given token') || text.includes('session_expired') || text.includes('Token is invalid'))
}

/** Current UI language, shared with i18n.js (see LANGUAGE_STORAGE_KEY). */
function currentLanguage() {
  return localStorage.getItem('library_lang') || 'uz'
}

api.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  config.headers['Accept-Language'] = currentLanguage()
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
      // A bare axios call: the api instance would loop back through this interceptor.
      const response = await axios.post(apiUrl('/auth/refresh/'), { refresh: refreshToken })
      const newAccess = response.data.access
      setTokens(newAccess, response.data.refresh || refreshToken)
      resolvePendingRequests(newAccess)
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
  const firstEntry = Object.entries(data)[0]
  if (!firstEntry) return fallback
  const [, value] = firstEntry
  if (Array.isArray(value)) return value[0]
  if (typeof value === 'string') return value
  return fallback
}

/**
 * Downloads a book PDF through XHR so a 403 (restricted title) surfaces as a
 * rejected promise instead of a raw JSON page in a new browser tab.
 */
export async function downloadBookFile(bookId) {
  const response = await api.get(`/books/${bookId}/download/`, { responseType: 'blob' })
  const disposition = response.headers['content-disposition'] || ''
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition)
  const filename = match ? decodeURIComponent(match[1]) : `book-${bookId}.pdf`

  const blobUrl = window.URL.createObjectURL(response.data)
  const link = document.createElement('a')
  link.href = blobUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Give the browser a moment to start the download before revoking the URL.
  window.setTimeout(() => window.URL.revokeObjectURL(blobUrl), 2000)
}

/** Reads a JSON error body that arrived as a Blob (responseType: 'blob'). */
export async function readBlobError(error, fallback) {
  const data = error?.response?.data
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text())
      return parsed.detail || parsed.message || fallback
    } catch {
      return fallback
    }
  }
  return extractErrorMessage(error, fallback)
}

export { clearTokens, getRefreshToken, setTokens, getAccessToken }
export default api
