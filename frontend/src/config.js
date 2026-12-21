// Single source of truth for the backend location.
//
// Production: the SPA is served from https://library.example.com and talks to the API
// on https://api.library.example.com (VITE_API_BASE_URL, see .env.production).
// Development: the value is empty, so requests stay relative ("/api/...") and
// the Vite dev proxy forwards them to the backend.

const RAW_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').trim()

/** Base URL of the REST API, never with a trailing slash. */
export const API_BASE_URL = RAW_BASE.replace(/\/+$/, '') || '/api'

/** Origin that serves uploaded media; empty means "same origin as the page". */
export const API_ORIGIN = /^https?:\/\//i.test(API_BASE_URL)
  ? new URL(API_BASE_URL).origin
  : ''

/**
 * Absolute URL for an API path, e.g. apiUrl('/books/12/read/').
 * Safe to hand to window.open() or an <a href> across domains.
 */
export function apiUrl(path = '') {
  const suffix = String(path).startsWith('/') ? path : `/${path}`
  return `${API_BASE_URL}${suffix}`
}

/** Absolute URL for a media path returned by the backend as a relative one. */
export function mediaUrl(path = '') {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  const suffix = String(path).startsWith('/') ? path : `/${path}`
  return `${API_ORIGIN}${suffix}`
}
