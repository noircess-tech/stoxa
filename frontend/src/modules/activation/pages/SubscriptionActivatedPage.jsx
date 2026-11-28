import OnboardingStatusCard from '../components/OnboardingStatusCard.jsx'

export default function SubscriptionActivatedPage({ completed }) {
  return (
    <OnboardingStatusCard title="Workspace ready" ready completed={completed}>
      <p className="mt-4 text-sm text-body">Your subscription is active and your workspace is ready.</p>
    </OnboardingStatusCard>
  )
}
