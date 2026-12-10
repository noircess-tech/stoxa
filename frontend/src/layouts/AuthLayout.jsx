import { isInstalled } from '../mobile/platform.js'
import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import PageTransition from '../components/animations/PageTransition.jsx'
import Footer from '../modules/landing/components/Footer.jsx'
import Navbar from '../modules/landing/components/Navbar.jsx'

export default function AuthLayout({ children }) {
  const { pathname } = useLocation()
  const main = useRef(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    main.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <div className="public-background flex min-h-dvh flex-col px-[clamp(0.875rem,4vw,3rem)]">
      {!isInstalled() && <Navbar />}
      <main ref={main} id="auth-content" className="mx-auto w-full max-w-2xl flex-1 py-[clamp(1rem,5vw,4rem)]">
        <PageTransition>{children ?? <Outlet />}</PageTransition>
      </main>
      {!isInstalled() && <Footer />}
    </div>
  )
}
