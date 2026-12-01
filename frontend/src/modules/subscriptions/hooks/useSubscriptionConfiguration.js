import { useContext } from 'react'
import { SubscriptionConfigurationContext } from '../context/SubscriptionConfigurationContext.jsx'

export function useSubscriptionConfiguration() {
  const context = useContext(SubscriptionConfigurationContext)
  if (!context) throw new Error('Subscription configuration requires its provider.')
  return context
}
