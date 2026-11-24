import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import BenefitsSection from '../components/BenefitsSection.jsx'
import CTASection from '../components/CTASection.jsx'
import FAQSection from '../components/FAQSection.jsx'
import HeroSection from '../components/HeroSection.jsx'
import ModuleShowcase from '../components/ModuleShowcase.jsx'
import PlatformOverview from '../components/PlatformOverview.jsx'
import PricingPreview from '../components/PricingPreview.jsx'

export default function LandingPage() {
  const { hash, key } = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    if (hash === '#product' || hash === '#modules') {
      const section = document.getElementById(hash.slice(1))
      section?.scrollIntoView({ block: 'start' })
      section?.focus({ preventScroll: true })
    } else if (!hash && navigationType !== 'POP') {
      window.scrollTo(0, 0)
      document.getElementById('public-content')?.focus({ preventScroll: true })
    }
  }, [hash, key, navigationType])

  return (
    <>
      <HeroSection />
      <PlatformOverview />
      <ModuleShowcase />
      <BenefitsSection />
      <PricingPreview />
      <FAQSection />
      <CTASection />
    </>
  )
}
