export function sendSuccess(response, status, data) {
  return response.status(status).json(data)
}
