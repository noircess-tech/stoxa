import BenefitsSection from '../components/BenefitsSection.jsx'
import CTASection from '../components/CTASection.jsx'
import FAQSection from '../components/FAQSection.jsx'
import HeroSection from '../components/HeroSection.jsx'
import ModuleShowcase from '../components/ModuleShowcase.jsx'
import PlatformOverview from '../components/PlatformOverview.jsx'
import PricingPreview from '../components/PricingPreview.jsx'
import { useLandingNavigation } from '../hooks/useLandingNavigation.js'

export default function LandingPage() {
  useLandingNavigation()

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
