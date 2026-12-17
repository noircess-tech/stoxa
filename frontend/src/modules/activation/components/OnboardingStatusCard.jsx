import Alert from '../../../components/ui/Alert.jsx'
import Card from '../../../components/ui/Card.jsx'
import ActivationStatusIndicator from './ActivationStatusIndicator.jsx'
import OnboardingTimeline from './OnboardingTimeline.jsx'

export default function OnboardingStatusCard({ title, ready, completed, unavailable, children }) {
  return (
    <Card as="section" surface="inset" aria-labelledby="activation-title">
      <ActivationStatusIndicator title={unavailable ? 'Activation status unavailable' : title} ready={ready && !unavailable} />
      <OnboardingTimeline completed={completed} updating={!unavailable} />
      {unavailable ? <Alert tone="error" className="mt-4">We couldn’t load activation progress. Check status again to retry.</Alert> : children}
    </Card>
  )
}
