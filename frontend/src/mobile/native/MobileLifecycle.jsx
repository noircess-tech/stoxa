import { resolveMobileLink } from '../links.js'
import { useEffect } from 'react'
import { App } from '@capacitor/app'
import { Keyboard } from '@capacitor/keyboard'
import { SplashScreen } from '@capacitor/splash-screen'
import { StatusBar, Style } from '@capacitor/status-bar'
import { useNavigate } from 'react-router-dom'
import { isNative } from '../platform.js'
import { useDevice } from '../../components/device/useDevice.js'
export default function MobileLifecycle() {
 const navigate=useNavigate()
 const {isOnline}=useDevice()
 useEffect(()=>{
 if(!isNative)return
 document.body.classList.add('stoxa-native')
 const openLink=({url})=>{const path=resolveMobileLink(url);if(path)navigate(path)}
 App.getLaunchUrl().then(result=>{if(result)openLink(result)}).catch(()=>{})
 const handles=[
 App.addListener('appUrlOpen',openLink),
 App.addListener('backButton',({canGoBack})=>{if(canGoBack)navigate(-1)}),
 App.addListener('appStateChange',({isActive})=>{if(isActive)window.dispatchEvent(new Event('stoxa:foreground'))}),
 Keyboard.addListener('keyboardWillShow',({keyboardHeight})=>document.documentElement.style.setProperty('--stoxa-keyboard-height',keyboardHeight+'px')),
 Keyboard.addListener('keyboardWillHide',()=>document.documentElement.style.removeProperty('--stoxa-keyboard-height'))
 ]
 StatusBar.setStyle({style:Style.Dark}).catch(()=>{})
 const fallback=setTimeout(()=>SplashScreen.hide().catch(()=>{}),1500)
 return ()=>{clearTimeout(fallback);document.body.classList.remove('stoxa-native');document.documentElement.style.removeProperty('--stoxa-keyboard-height');handles.forEach(h=>h.then(v=>v.remove()).catch(()=>{}))}
 },[navigate])
 return isOnline?null:<div role="status" className="stoxa-device-offline fixed inset-x-0 z-50 bg-amber-900 p-2 text-center text-sm text-white">No internet connection. Reconnect to continue.</div>
}
