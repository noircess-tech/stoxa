import { useState } from 'react'
import { KeyboardAvoidingView, Platform, StatusBar, StyleSheet, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import RegistrationNavigator from './OnboardingNavigator.jsx'
import SplashScreen from '../features/welcome/screens/SplashScreen.jsx'
import AccountNavigator from './AccountNavigator.jsx'
import ChangePasswordScreen from '../features/account/screens/ChangePasswordScreen.jsx'

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f7f5fb' },
})

export default function RootNavigator() {
  const [launching, setLaunching] = useState(true)
  const [showAccount, setShowAccount] = useState(false)
  const [showChangePassword, setShowChangePassword] = useState(false)

  const finishLaunch = () => setLaunching(false)

  if (launching) {
    return (
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        <SplashScreen onReady={finishLaunch} />
      </SafeAreaView>
    )
  }

  if (showChangePassword) {
    return (
      <ChangePasswordScreen onBack={() => setShowChangePassword(false)} />
    )
  }

  if (showAccount) {
    return (
      <AccountNavigator
        onBack={() => setShowAccount(false)}
        onChangePassword={() => setShowChangePassword(true)}
      />
    )
  }

  return (
    <RegistrationNavigator onComplete={() => setShowAccount(true)} />
  )
}
