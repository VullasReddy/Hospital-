// Centralised API client for the Django REST backend.
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
export const DEMO_FALLBACK = import.meta.env.VITE_DEMO_FALLBACK !== 'false'
export const isApiConfigured = () => Boolean(API_BASE_URL)

let tokens = (() => { try { return JSON.parse(localStorage.getItem('hms_tokens') || 'null') } catch { return null } })()
export const setTokens = (t) => { tokens = t; try { t ? localStorage.setItem('hms_tokens', JSON.stringify(t)) : localStorage.removeItem('hms_tokens') } catch {} }

export class ApiError extends Error { constructor(msg, status, data) { super(msg); this.status = status; this.data = data } }

export async function request(path, { method = 'GET', body, params } = {}) {
  if (!isApiConfigured()) throw new ApiError('API not configured', 0)
  const url = new URL(API_BASE_URL + path)
  if (params) Object.entries(params).forEach(([k, v]) => v != null && v !== '' && url.searchParams.set(k, v))
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(tokens?.access ? { Authorization: `Bearer ${tokens.access}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(data?.detail || `Request failed (${res.status})`, res.status, data)
  return data
}

// Try the live API; if it is not configured or fails and demo fallback is enabled, use demo data.
export async function withFallback(apiCall, demoValue) {
  if (!isApiConfigured()) return { data: typeof demoValue === 'function' ? demoValue() : demoValue, source: 'demo' }
  try { return { data: await apiCall(), source: 'api' } } catch (e) {
    if (!DEMO_FALLBACK) throw e
    console.warn('[HMS] API failed, using demo data:', e.message)
    return { data: typeof demoValue === 'function' ? demoValue() : demoValue, source: 'demo', error: e.message }
  }
}
