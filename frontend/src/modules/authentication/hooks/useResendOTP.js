import { useState } from 'react'
import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
import { remainingSeconds } from '../components/OTPResendTimer.jsx'

export function useResendOTP({ challenge, now, resend, runRequest, onSuccess }) {
  const [failure, setFailure] = useState(null)
  const [notice, setNotice] = useState('')
  const resendAt = Math.max(challenge?.resendAt ?? 0, failure?.retryAt ?? 0)

  async function resendCode() {
    if (!challenge || resendAt > Date.now()) return
    const result = await runRequest('resend', resend)
    if (!result) return
    if (result.code) {
      setFailure(result)
      setNotice('')
    } else {
      setFailure(null)
      setNotice(isOnboardingPreview ? 'The sample code is ready to use again.' : 'A new code was sent to your email address.')
      onSuccess()
    }
  }

  return { resendCode, resendIn: remainingSeconds(resendAt, now), resendError: failure?.code, notice }
}
