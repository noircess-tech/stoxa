import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../../context/AuthContext.jsx'
import { remainingSeconds } from '../components/OTPResendTimer.jsx'
import { otpLength } from '../validation/otpSchema.js'
import { useResendOTP } from './useResendOTP.js'

export function useVerifyEmail(focusCode) {
  const { state: { account, challenge, emailVerified }, verifyEmail, resend } = useAuth()
  const requestPending = useRef(false)
  const verified = useRef(false)
  const [code, setCode] = useState('')
  const [now, setNow] = useState(Date.now)
  const [codeError, setCodeError] = useState('')
  const [pending, setPending] = useState(null)
  const [verifyRetryAt, setVerifyRetryAt] = useState(0)
  const [moveAfterVerification, setMoveAfterVerification] = useState(false)

  useEffect(() => {
    if (emailVerified) return
    const ticker = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(ticker)
  }, [emailVerified])

  async function runRequest(action, request) {
    if (requestPending.current || verified.current) return null
    requestPending.current = true
    setPending(action)
    setCodeError('')
    try {
      return await request()
    } finally {
      requestPending.current = false
      setPending(null)
      setNow(Date.now())
    }
  }

  const resendState = useResendOTP({ challenge, now, resend, runRequest, onSuccess: () => {
    setCode('')
    setVerifyRetryAt(0)
    focusCode()
  } })

  async function checkCode(value) {
    const submittedAt = Date.now()
    if (!challenge || requestPending.current || verified.current || challenge.expiresAt <= submittedAt || verifyRetryAt > submittedAt) return
    if (value.length !== otpLength) {
      setCodeError('Enter all six digits.')
      focusCode()
      return
    }
    const result = await runRequest('verify', () => verifyEmail(value))
    if (!result) return
    if (result.code) {
      setCodeError(result.code)
      setVerifyRetryAt(result.retryAt ?? 0)
      focusCode()
    } else {
      verified.current = true
      setMoveAfterVerification(true)
    }
  }

  function changeCode(value) {
    if (value === code) return
    setCode(value)
    setCodeError('')
    if (value.length === otpLength) void checkCode(value)
  }

  return { account, emailVerified, code, codeError, pending, moveAfterVerification, changeCode, checkCode,
    expiresIn: remainingSeconds(challenge?.expiresAt ?? 0, now), verifyIn: remainingSeconds(verifyRetryAt, now), ...resendState }
}
