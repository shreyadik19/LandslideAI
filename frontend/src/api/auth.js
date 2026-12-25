import api from './client'

export async function loginRequest(identifier, password) {
  const response = await api.post('/api/auth/login', { identifier, password })
  return response.data
}

export async function registerRequest(payload) {
  const response = await api.post('/api/auth/register', payload)
  return response.data
}

export async function fetchMe() {
  const response = await api.get('/api/auth/me')
  return response.data
}
