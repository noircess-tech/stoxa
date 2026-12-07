import { useEffect, useRef } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { contactFaqPath, pricingConfigurationAnchor, publicPaths } from '../constants/routePaths.js'
import Footer from '../modules/landing/components/Footer.jsx'
import Navbar from '../modules/landing/components/Navbar.jsx'
import { useSubscriptionConfiguration } from '../modules/subscriptions/hooks/useSubscriptionConfiguration.js'

export default function PublicLayout() {
  const { pathname, hash, key } = useLocation()
  const { publicCatalogueLoading } = useSubscriptionConfiguration()
  const main = useRef(null)
  const originalTheme = [publicPaths.product, publicPaths.industries].includes(pathname)
  const legacyFaq = pathname !== publicPaths.contact && ['#faq', '#pricing-faq'].includes(hash)
  const legacyDemo = pathname === publicPaths.contact && hash === '#demo'
  const waitingForPricing = pathname === publicPaths.pricing && publicCatalogueLoading &&
    [pricingConfigurationAnchor, '#platform-comparison', '#subscription-plans'].includes(hash)

  useEffect(() => {
    if (legacyDemo || legacyFaq || waitingForPricing || pathname === publicPaths.home) return

    const section = hash ? document.getElementById(hash.slice(1)) : null
    if (section && main.current?.contains(section)) {
      section.scrollIntoView({ block: 'start' })
      section.focus({ preventScroll: true })
      return
    }

    window.scrollTo(0, 0)
    main.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [pathname, hash, key, legacyDemo, legacyFaq, waitingForPricing])

  if (legacyDemo) return <Navigate replace to={publicPaths.demo} />
  if (legacyFaq) return <Navigate replace to={contactFaqPath} />

  return (
    <div className={`public-background flex min-h-screen flex-col px-[clamp(0.875rem,4vw,3rem)] ${originalTheme ? 'stoxa-original-theme' : ''} ${pathname === publicPaths.pricing ? 'subscription-billing-theme' : ''}`}>
      <Navbar />
      <main ref={main} id="public-content" tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 pb-[clamp(2rem,7vw,6rem)] pt-[clamp(0.75rem,2.5vw,2rem)]">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
