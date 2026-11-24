import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { publicPaths } from '../constants/routePaths.js'
import Footer from '../modules/landing/components/Footer.jsx'
import Navbar from '../modules/landing/components/Navbar.jsx'

export default function PublicLayout() {
  const { pathname, hash, key } = useLocation()
  const main = useRef(null)

  useEffect(() => {
    if (pathname === publicPaths.home) return

    const section = hash ? document.getElementById(hash.slice(1)) : null
    if (section && main.current?.contains(section)) {
      section.scrollIntoView({ block: 'start' })
      section.focus({ preventScroll: true })
      return
    }

    window.scrollTo(0, 0)
    main.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [pathname, hash, key])

  return (
    <div className="public-background flex min-h-screen flex-col px-[clamp(0.875rem,4vw,3rem)]">
      <Navbar />
      <main ref={main} id="public-content" tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 pb-[clamp(2rem,7vw,6rem)] pt-[clamp(0.75rem,2.5vw,2rem)]">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
