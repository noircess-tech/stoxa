import { useSearchParams } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'
import ConfiguredPricingPage from './ConfiguredPricingPage.jsx'

export default function PricingPage() {
  const { publicCatalogue, publicCatalogueLoading, plansError, retryPlans } = useSubscriptionConfiguration()
  const [params] = useSearchParams()
  if (publicCatalogueLoading || !publicCatalogue) return (
    <section className="public-glass rounded-panel p-6">
      <h1 tabIndex={-1} className="section-heading">Pricing</h1>
      {publicCatalogueLoading ? <Spinner className="mt-4" label="Loading subscription plans" /> : (
        <div className="mt-4 space-y-3">
          <p role="status">{plansError || 'There are no published subscription plans at the moment.'}</p>
          <Button onClick={retryPlans}>Try again</Button>
        </div>
      )}
    </section>
  )
  const preferredPlanCode = publicCatalogue.plans.find(plan => plan.code === params.get('plan'))?.code

  return <ConfiguredPricingPage key={preferredPlanCode ?? ''} catalogue={publicCatalogue} preferredPlanCode={preferredPlanCode} />
}
