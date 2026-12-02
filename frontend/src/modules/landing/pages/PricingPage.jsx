import { useSearchParams } from 'react-router-dom'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'
import ConfiguredPricingPage from './ConfiguredPricingPage.jsx'

export default function PricingPage() {
  const { publicCatalogue } = useSubscriptionConfiguration()
  const [params] = useSearchParams()
  const preferredPlanCode = publicCatalogue.plans.find(plan => plan.code === params.get('plan'))?.code

  return <ConfiguredPricingPage key={preferredPlanCode ?? ''} catalogue={publicCatalogue} preferredPlanCode={preferredPlanCode} />
}
