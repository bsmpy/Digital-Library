// The admin panel is served from https://library.example.com/admin/ while the API lives
// on https://api.library.example.com — so the base URL has to be absolute in production.

const RAW_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').trim()

export const API_BASE_URL = RAW_BASE.replace(/\/+$/, '') || '/api'

/** Router basename, kept in sync with vite's `base`. */
export const ROUTER_BASENAME = (import.meta.env.BASE_URL || '/').replace(/\/$/, '') || '/'

export function apiUrl(path = '') {
  const suffix = String(path).startsWith('/') ? path : `/${path}`
  return `${API_BASE_URL}${suffix}`
}

/** URL of a file inside the panel's own public/ folder (respects the /admin/ base). */
export function assetUrl(name) {
  return `${import.meta.env.BASE_URL}${String(name).replace(/^\//, '')}`
}
