import { useNavigate } from 'react-router-dom'
import { publicPaths, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { isOnboardingPreview, sampleAccount } from '../../onboarding-preview/previewConfig.js'

export function useRegister(preferredPlan) {
  const { state, createAccount } = useAuth()
  const navigate = useNavigate()

  async function submit(values) {
    const errors = await createAccount(values)
    if (!Object.keys(errors).length) navigate(withPreferredPlan(registrationPaths.verify, preferredPlan?.code))
    return errors
  }

  return {
    initialValues: isOnboardingPreview ? sampleAccount : state.account ?? {},
    backTo: isOnboardingPreview ? undefined : preferredPlan ? publicPaths.pricing : publicPaths.home,
    submit,
  }
}
