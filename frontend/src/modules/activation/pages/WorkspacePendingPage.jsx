import OnboardingStatusCard from '../components/OnboardingStatusCard.jsx'

export default function WorkspacePendingPage({ preparing, completed, unavailable }) {
  return (
    <OnboardingStatusCard title={preparing ? 'Preparing your workspace' : 'Activating your subscription'}
      completed={completed} unavailable={unavailable}>
      <p className="mt-4 text-sm text-body">This page checks for updates automatically.</p>
    </OnboardingStatusCard>
  )
}
