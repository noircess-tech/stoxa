import { useEffect } from 'react'
import { SplashScreen as NativeSplash } from '@capacitor/splash-screen'
import { isNative } from '../platform.js'
import { mobileBrandIcon } from './MobileBrand.jsx'

export default function SplashScreen({ restoring = false, error, onRetry, onSignIn }) {
  useEffect(() => { if (isNative) NativeSplash.hide().catch(() => {}) }, [])
  return <main className="stoxa-mobile-entry stoxa-session-splash" aria-label="Opening STOXA">
    <div className="stoxa-session-center">
      <div className="stoxa-session-mark"><img src={mobileBrandIcon} alt="" width="96" height="96"/></div>
      <strong className="stoxa-session-wordmark">STOXA</strong>
      <p className="stoxa-entry-credit">Powered by NOIRCESS</p>
      <div className="stoxa-session-copy" role={error?'alert':'status'} aria-live="polite">
        <h1>{error?'Connection interrupted':restoring?'Welcome back':'Opening STOXA'}</h1>
        <p>{error|| (restoring?'Restoring your workspace…':'Checking your session…')}</p>
        {!error&&<div className="stoxa-session-loader" aria-hidden="true"><i/></div>}
      </div>
      {error&&<div className="stoxa-session-buttons">
        {onRetry&&<button type="button" className="stoxa-entry-primary" onClick={onRetry}>Try again</button>}
        {onSignIn&&<button type="button" className="stoxa-entry-secondary" onClick={onSignIn}>Sign in again</button>}
      </div>}
    </div>
  </main>
}
