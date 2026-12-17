import { useEffect, useRef, useState } from 'react'
import { LazyMotion, domAnimation, useReducedMotion } from 'framer-motion'
import OTPInput from '../../authentication/components/OTPInput.jsx'
import { postJson } from '../../../services/apiClient.js'
import { clearNativeToken } from '../../../mobile/native/sessionStorage.js'
import { advanceSessionEpoch, sessionEpoch } from '../../sessions/services/sessionEvents.js'

export default function EmailChangeEditor({ email, csrfToken, ready, organisationProfile, onComplete }) {
  const [newEmail,setNewEmail] = useState('')
  const [password,setPassword] = useState('')
  const [code,setCode] = useState('')
  const [challenge,setChallenge] = useState(null)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [done,setDone] = useState(false)
  const [expiresAt,setExpiresAt] = useState(0)
  const [resendAt,setResendAt] = useState(0)
  const [now,setNow] = useState(Date.now)
  const formRef = useRef(null)
  useEffect(()=>{if(!challenge || done)return;const timer=setInterval(()=>setNow(Date.now()),1000);return ()=>clearInterval(timer)},[challenge,done])
  useEffect(()=>{if(challenge)formRef.current?.elements.namedItem('otp')?.focus()},[challenge])
  const inFlight = useRef(false)
  const reduceMotion = useReducedMotion()
  const base = organisationProfile ? '/api/auth/organisation/email-change' : '/api/platform/account/email-change'
  async function submit(event) {
    event.preventDefault()
    await send(code)
  }
  async function send(nextCode, resend = false) {
    if (inFlight.current || !ready || !password || (resend && Date.now()<resendAt) || (challenge && !resend && (Date.now()>=expiresAt || !/^\d{6}$/.test(nextCode)))) return
    inFlight.current = true
    setBusy(true); setError('')
    const confirming = Boolean(challenge && !resend)
    const epoch = sessionEpoch()
    try {
      const response = await postJson(base + (confirming ? '/confirm' : '/request'), confirming ? {challengeId:challenge,code:nextCode,currentPassword:password} : {email:newEmail,currentPassword:password}, {csrfToken,sessionRequired:organisationProfile})
      const body = await response.json().catch(()=>null)
      if (!response.ok) throw new Error(body?.message || 'Unable to change email. Try again.')
      if (epoch !== sessionEpoch()) return
      if (!confirming) {
        if (!body?.challengeId) throw new Error('Verification could not be started.')
        setChallenge(body.challengeId); setCode(''); setNow(Date.now()); setExpiresAt(Date.parse(body.expiresAt)); setResendAt(Date.now()+60000)
      } else {
        if (!body?.reauthenticationRequired) throw new Error('Unable to confirm email change.')
        setDone(true); setPassword(''); setCode('')
        advanceSessionEpoch()
        if (organisationProfile) await clearNativeToken().catch(()=>{})
        if (onComplete) await onComplete()
        else window.setTimeout(()=>window.location.reload(),1200)
      }
    } catch (cause) { setError(cause.message) }
    finally { inFlight.current = false; setBusy(false) }
  }
  const field = 'min-h-11 w-full rounded-xl border border-(--workspace-line) bg-(--color-surface) px-3 text-heading'
  return <form ref={formRef} onSubmit={submit} className="mt-4 space-y-4 text-sm text-body" aria-busy={busy}>
    <p>Current email: <strong className="text-heading">{email}</strong></p>
    <p>Changing your email signs you out of all sessions, including linked administrator and organisation accounts.</p>
    {done ? <p role="status">Email changed. Sign in again with your new email.</p> : <>
      <label className="grid gap-2">New email address<input className={field} type="email" autoComplete="email" maxLength={254} required disabled={busy || Boolean(challenge)} value={newEmail} onChange={e=>setNewEmail(e.target.value)} /></label>
      <label className="grid gap-2">Current password<input className={field} type="password" autoComplete="current-password" maxLength={256} required disabled={busy} value={password} onChange={e=>setPassword(e.target.value)} /></label>
      {challenge && <LazyMotion features={domAnimation}><OTPInput code={code} onChange={value=>{setCode(value);setError('');if(value.length===6) void send(value)}} readOnly={busy || now>=expiresAt} verifying={busy} invalid={Boolean(error)} reduceMotion={reduceMotion} /><p role="status">{busy ? 'Verifying your code…' : 'Enter, paste or autofill the six digits to verify automatically.'}</p><p role="timer">{now>=expiresAt ? 'Code expired.' : 'Code expires in '+Math.ceil((expiresAt-now)/1000)+' seconds'}</p><button type="button" disabled={busy || now<resendAt || !password} onClick={()=>void send('',true)} className="underline">{now<resendAt ? 'Resend in '+Math.ceil((resendAt-now)/1000)+'s' : 'Resend code'}</button></LazyMotion>}
      <button type="submit" disabled={!ready || busy || Boolean(challenge && now>=expiresAt)} className="workspace-button-primary min-h-11 rounded-xl border px-4 py-2 font-semibold disabled:opacity-50">{busy ? 'Please wait…' : challenge ? 'Verify and change email' : 'Send verification code'}</button>
      {challenge && <button type="button" disabled={busy} className="ml-3 underline" onClick={()=>{setChallenge(null);setCode('');setPassword('');setError('')}}>Start again</button>}
    </>}
    {error && <p role="alert" className="text-red-400">{error}</p>}
  </form>
}
