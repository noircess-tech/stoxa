import { useCallback, useState } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import RegistrationNavigator from '../navigation/OnboardingNavigator.jsx'
import SplashScreen from '../features/welcome/screens/SplashScreen.jsx'
export default function App() {
  const [launching, setLaunching] = useState(true)
  const finishLaunch = useCallback(() => setLaunching(false), [])
  return <SafeAreaProvider>
    {launching ? <SplashScreen onReady={finishLaunch} /> : <RegistrationNavigator />}
  </SafeAreaProvider>
}
