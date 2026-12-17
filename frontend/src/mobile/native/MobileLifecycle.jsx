import { useEffect, useRef } from 'react'
import { App } from '@capacitor/app'
import { Keyboard } from '@capacitor/keyboard'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import { useNavigate, useLocation } from 'react-router-dom'
import { isNative } from '../platform.js'
import { useDevice } from '../../components/device/useDevice.js'
import { resolveMobileLink } from '../links.js'
import { nativeBackAction } from './navigation.js'
import NativeUpdateNotice from './NativeUpdateNotice.jsx'

export default function MobileLifecycle() {
  const navigate = useNavigate(), location = useLocation()
  const current = useRef({ navigate, location })
  current.current = { navigate, location }
  const { isOnline } = useDevice()
  useEffect(() => {
    if (!isNative) return
    let active = true, keyboardOpen = false, launchHandled = false
    const handles = []
    const listen = promise => handles.push(promise.then(handle => { if (!active) void handle.remove().catch(()=>{}); return handle }).catch(()=>null))
    const keyboard = height => {
      keyboardOpen = height > 0
      document.documentElement.toggleAttribute('data-stoxa-keyboard-open', keyboardOpen)
      document.documentElement.style.setProperty('--stoxa-keyboard-height', Math.max(0,height) + 'px')
      if (keyboardOpen) requestAnimationFrame(() => {
        if (active && keyboardOpen && document.activeElement?.matches('input,textarea,select,[contenteditable]')) document.activeElement.scrollIntoView({ block: 'nearest', behavior: 'instant' })
      })
    }
    document.body.classList.add('stoxa-native')
    function openLink({url}) {
      if (!active) return
      const path = resolveMobileLink(url)
      if (path) {
        launchHandled = true
        const { location, navigate } = current.current
        if (path !== location.pathname + location.search + location.hash) navigate(path, { replace: true })
      }
    }
    listen(App.addListener('appUrlOpen', openLink))
    App.getLaunchUrl().then(result => { if (active && result && !launchHandled) openLink(result) }).catch(()=>{})
    listen(App.addListener('backButton', ({canGoBack}) => {
      if (!active) return
      const dialog = [...document.querySelectorAll('dialog[open]')].at(-1)
      const { navigate, location } = current.current
      const action = nativeBackAction({dialogOpen:Boolean(dialog),keyboardOpen,canGoBack,index:window.history.state?.idx,pathname:location.pathname})
      if (action === 'dialog') { dialog.dispatchEvent(new Event('cancel', {cancelable:true})); return }
      if (action === 'keyboard') { void Keyboard.hide().catch(()=>{}); return }
      if (action === 'history') navigate(-1)
      else if (action.startsWith('/')) navigate(action,{replace:true})
    }))
    listen(App.addListener('appStateChange', ({isActive}) => { if (active && isActive) window.dispatchEvent(new Event('stoxa:foreground')) }))
    listen(Keyboard.addListener('keyboardWillShow', ({keyboardHeight}) => keyboard(keyboardHeight)))
    listen(Keyboard.addListener('keyboardWillHide', () => keyboard(0)))
    StatusBar.setStyle({style:Style.Dark}).catch(()=>{})
    // Release the OS launch window after React has committed and painted, without an artificial wait.
    let nextFrame
    const frame = requestAnimationFrame(() => {
      nextFrame = requestAnimationFrame(() => {
        if (!active) return
        document.documentElement.removeAttribute('data-stoxa-native-starting')
        void SplashScreen.hide({fadeOutDuration:0}).catch(()=>{})
      })
    })
    return () => {
      active=false; cancelAnimationFrame(frame); if(nextFrame!=null) cancelAnimationFrame(nextFrame)
      document.body.classList.remove('stoxa-native')
      document.documentElement.removeAttribute('data-stoxa-keyboard-open')
      document.documentElement.style.removeProperty('--stoxa-keyboard-height')
      handles.forEach(promise=>promise.then(handle=>handle?.remove()).catch(()=>{}))
    }
  }, [])
  return <><NativeUpdateNotice />{!isOnline && <div role="status" className="stoxa-device-offline fixed inset-x-0 z-50 bg-amber-900 p-2 text-center text-sm text-white">No internet connection. Reconnect to continue.</div>}</>
}
