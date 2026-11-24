const apiOrigin = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')

export function postJson(path, data, options) {
  return fetch(apiOrigin + path, {
    ...options,
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    body: JSON.stringify(data),
  })
}
