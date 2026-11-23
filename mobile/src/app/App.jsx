import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import RegistrationNavigator from '../navigation/OnboardingNavigator.jsx'

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f7f5fb' }}>
        <StatusBar style="dark" />
        <RegistrationNavigator />
      </SafeAreaView>
    </SafeAreaProvider>
  )
}
