import { isMobileExperience } from '../mobile/platform.js'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import MobileBrand from '../mobile/screens/MobileBrand.jsx'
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

  const mobile = isMobileExperience()
  if (mobile) return <div className="stoxa-mobile-entry stoxa-mobile-auth">
    <header className="stoxa-mobile-form-header"><Link className="stoxa-entry-back" to="/welcome" aria-label="Back to welcome"><ArrowLeft size={21}/></Link><MobileBrand compact/></header>
    <main ref={main} id="auth-content" className="stoxa-mobile-form-content"><PageTransition>{children ?? <Outlet />}</PageTransition></main>
    <p className="stoxa-entry-credit">Powered by NOIRCESS</p>
  </div>
  return (
    <div className="public-background flex min-h-dvh flex-col px-[clamp(0.875rem,4vw,3rem)]">
      <Navbar />
      <main ref={main} id="auth-content" className="mx-auto w-full max-w-2xl flex-1 py-[clamp(1rem,5vw,4rem)]">
        <PageTransition>{children ?? <Outlet />}</PageTransition>
      </main>
      <Footer />
    </div>
  )
}
