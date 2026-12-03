export const maximumUsernameLength = 30
export const usernameHint = 'Use 3–30 letters, numbers, periods, underscores or hyphens. Start with a letter or number.'

export function validUsername(value) {
  return /^[a-z\d][a-z\d._-]{2,29}$/i.test(value?.trim() ?? '')
}
