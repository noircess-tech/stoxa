import { apiEndpoints } from './apiEndpoints.js'

const TOKEN_KEY = 'stoxa_mobile_token'

export async function getStoredToken() {
  try {
    const { AsyncStorage } = require('react-native')
    return await AsyncStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export async function storeToken(token) {
  try {
    const { AsyncStorage } = require('react-native')
    await AsyncStorage.setItem(TOKEN_KEY, token)
  } catch {}
}

export async function clearToken() {
  try {
    const { AsyncStorage } = require('react-native')
    await AsyncStorage.removeItem(TOKEN_KEY)
  } catch {}
}

async function request(method, url, body, headers = {}) {
  const token = await getStoredToken()
  const init = {
    method,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': 'Bearer ' + token } : {}),
      ...headers,
    },
  }
  if (body) init.body = JSON.stringify(body)

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 15000)
  init.signal = controller.signal

  try {
    const response = await fetch(url, init)
    clearTimeout(timeoutId)
    const data = await response.json().catch(() => null)

    if (!response.ok) {
      const error = new Error(data?.message || `Request failed with status ${response.status}`)
      error.status = response.status
      error.code = data?.code
      error.data = data
      throw error
    }

    return data
  } catch (cause) {
    clearTimeout(timeoutId)
    if (cause.name === 'AbortError') {
      const error = new Error('The request timed out. Check your connection and try again.')
      error.code = 'REQUEST_TIMEOUT'
      throw error
    }
    throw cause
  }
}

export const apiClient = {
  get: (url, headers) => request('GET', url, null, headers),
  post: (url, body, headers) => request('POST', url, body, headers),
  postJson: (url, body, headers) => request('POST', url, body, headers),
}

export async function changePassword({ currentPassword, password }) {
  return apiClient.post(apiEndpoints.auth.changePassword, {
    currentPassword,
    password,
  })
}

export async function login(identifier, password) {
  const data = await apiClient.post(apiEndpoints.auth.login, {
    identifier,
    password,
  })
  if (data.sessionToken) {
    await storeToken(data.sessionToken)
  }
  return data
}

export async function logout() {
  try {
    await apiClient.post(apiEndpoints.auth.logout, {})
  } catch {}
  await clearToken()
}
