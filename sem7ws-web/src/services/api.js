const API_BASE = '/api'

export class ApiError extends Error {
  constructor(message, status = 500, data = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export function getStoredToken() {
  return localStorage.getItem('przemienniki_admin_token')
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('przemienniki_admin_token', token)
  } else {
    localStorage.removeItem('przemienniki_admin_token')
  }
}

async function request(endpoint, options = {}) {
  const token = getStoredToken()
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(options.headers || {})
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    })
  } catch (err) {
    throw new ApiError('Brak połączenia z serwerem API. Upewnij się, że backend jest uruchomiony.', 0)
  }

  if (response.status === 204) {
    return null
  }

  let data = null
  const contentType = response.headers.get('content-type')
  if (contentType && contentType.includes('application/json')) {
    try {
      data = await response.json()
    } catch {
      data = null
    }
  }

  if (response.status === 401) {
    setStoredToken(null)
    // Nie emitujemy błędu wygaśnięcia sesji, gdy użytkownik po prostu błędnie loguje się w /auth/login
    if (!endpoint.startsWith('/auth/login')) {
      window.dispatchEvent(new CustomEvent('auth:unauthorized'))
    }
    const errorMsg = data?.message || 'Nieprawidłowy znak wywoławczy lub hasło.'
    throw new ApiError(errorMsg, 401, data)
  }

  if (response.status === 403) {
    window.dispatchEvent(new CustomEvent('auth:forbidden'))
    throw new ApiError(data?.message || 'Brak uprawnień do wykonania tej operacji.', 403, data)
  }

  if (!response.ok) {
    let errorMsg = data?.message || data?.title || `Błąd serwera (${response.status})`
    if (data?.errors && typeof data.errors === 'object') {
      const details = Object.entries(data.errors)
        .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : msgs}`)
        .join(' | ')
      if (details) errorMsg = details
    }
    throw new ApiError(errorMsg, response.status, data)
  }

  return data
}

export const api = {
  // Auth
  login: (callsign, password) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      callsign: callsign.trim().toUpperCase(),
      password
    })
  }),

  getMe: () => request('/auth/me'),

  // Repeaters
  getRepeaters: (filters = {}) => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value)
      }
    })
    const qs = params.toString()
    return request(`/repeaters${qs ? '?' + qs : ''}`)
  },

  getRepeater: (id) => request(`/repeaters/${id}`),

  createRepeater: (data) => request('/repeaters', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  updateRepeater: (id, data) => request(`/repeaters/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  deleteRepeater: (id) => request(`/repeaters/${id}`, {
    method: 'DELETE'
  }),

  // Proposals
  getProposals: (status = '') => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : ''
    return request(`/proposals${qs}`)
  },

  reviewProposal: (id, action, note = '') => request(`/proposals/${id}/review`, {
    method: 'POST',
    body: JSON.stringify({ action, note })
  }),

  // Users
  getUsers: () => request('/users'),

  updateUser: (id, data) => request(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  deleteUser: (id) => request(`/users/${id}`, {
    method: 'DELETE'
  }),

  // Feedback
  getFeedback: () => request('/feedback'),

  deleteFeedback: (id) => request(`/feedback/${id}`, {
    method: 'DELETE'
  })
}
