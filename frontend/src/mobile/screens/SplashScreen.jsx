import { useEffect } from 'react'
import { SplashScreen as NativeSplash } from '@capacitor/splash-screen'
export default function SplashScreen() {
  useEffect(() => { NativeSplash.hide().catch(() => {}) }, [])
  return <main role="status" aria-label="Opening STOXA" className="fixed inset-0 z-50 grid place-items-center bg-[#190735] text-white">
    <div className="flex flex-col items-center gap-5"><img src="/stoxa-app-icon.png" alt="" className="h-24 w-24 rounded-3xl motion-safe:animate-pulse"/><strong className="text-2xl tracking-[0.3em]">STOXA</strong></div>
    <span className="absolute bottom-12 text-xs tracking-widest text-violet-200">Powered by NOIRCESS</span>
  </main>
}
