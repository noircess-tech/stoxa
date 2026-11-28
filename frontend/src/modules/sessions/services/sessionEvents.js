let epoch = 0

export const sessionExpiredEvent = 'stoxa:organisation-session-expired'
export const sessionEpoch = () => epoch
export const advanceSessionEpoch = () => { epoch += 1 }

export function notifySessionExpired(requestEpoch) {
  if (requestEpoch === epoch) {
    window.dispatchEvent(new CustomEvent(sessionExpiredEvent, { detail: requestEpoch }))
  }
}
