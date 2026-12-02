import CTASection from '../components/CTASection.jsx'
import HeroSection from '../components/HeroSection.jsx'
import ModuleShowcase from '../components/ModuleShowcase.jsx'
import PricingPreview from '../components/PricingPreview.jsx'
import { useLandingNavigation } from '../hooks/useLandingNavigation.js'

export default function LandingPage() {
  useLandingNavigation()

  return (
    <>
      <HeroSection />
      <ModuleShowcase />
      <PricingPreview />
      <CTASection />
    </>
  )
}
