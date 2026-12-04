// Centralised API client for the Django REST backend.
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
export const DEMO_FALLBACK = import.meta.env.VITE_DEMO_FALLBACK !== 'false'
export const isApiConfigured = () => Boolean(API_BASE_URL)

const readTokens = () => {
  try {
    return JSON.parse(sessionStorage.getItem('hms_tokens') || localStorage.getItem('hms_tokens') || 'null')
  } catch {
    return null
  }
}

let tokens = readTokens()
export const getTokens = () => tokens
export const setTokens = (t, remember = true) => {
  tokens = t
  try {
    if (!t) {
      sessionStorage.removeItem('hms_tokens')
      localStorage.removeItem('hms_tokens')
    } else {
      sessionStorage.setItem('hms_tokens', JSON.stringify(t))
      if (remember) localStorage.setItem('hms_tokens', JSON.stringify(t))
      else localStorage.removeItem('hms_tokens')
    }
  } catch {}
}

export class ApiError extends Error {
  constructor(msg, status, data) {
    super(msg)
    this.status = status
    this.data = data
  }
}

async function refreshAccessToken() {
  if (!tokens?.refresh) return false
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: tokens.refresh }),
    })
    if (!res.ok) return false
    const data = await res.json()
    if (!data?.access) return false
    setTokens({ ...tokens, access: data.access }, Boolean(localStorage.getItem('hms_tokens')))
    return true
  } catch {
    return false
  }
}

export async function request(path, { method = 'GET', body, params, _retried = false } = {}) {
  if (!isApiConfigured()) throw new ApiError('API not configured', 0)
  const url = new URL(API_BASE_URL + path)
  if (params) Object.entries(params).forEach(([k, v]) => v != null && v !== '' && url.searchParams.set(k, v))
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(tokens?.access ? { Authorization: `Bearer ${tokens.access}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (res.status === 401 && !_retried && !path.startsWith('/api/auth/') && await refreshAccessToken()) {
    return request(path, { method, body, params, _retried: true })
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(data?.detail || `Request failed (${res.status})`, res.status, data)
  return data
}

// Try the live API; if it is not configured or fails and demo fallback is enabled, use demo data.
export async function withFallback(apiCall, demoValue) {
  if (!isApiConfigured()) return { data: typeof demoValue === 'function' ? demoValue() : demoValue, source: 'demo' }
  try {
    return { data: await apiCall(), source: 'api' }
  } catch (e) {
    if (!DEMO_FALLBACK) throw e
    console.warn('[HMS] API failed, using demo data:', e.message)
    return { data: typeof demoValue === 'function' ? demoValue() : demoValue, source: 'demo', error: e.message }
  }
}
