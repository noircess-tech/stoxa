export const otpLength = 6

export function emptyOtpDigits() {
  return Array(otpLength).fill('')
}

export function readOtpDigits(value) {
  return value.replace(/\D/g, '').slice(0, otpLength)
}
