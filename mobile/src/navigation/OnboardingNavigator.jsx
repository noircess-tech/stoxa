import { useEffect, useState } from 'react'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaView } from 'react-native-safe-area-context'
import { BackHandler, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import {
  createPreviewAccount,
  initialRegistration,
  registerPreviewOrganisation,
  registrationSteps,
  resendPreviewCode,
  verifyPreviewEmail,
} from '../../../shared/onboarding/registration.mjs'
import { previewPlans } from '../../../shared/onboarding/plans.mjs'
import { Wordmark } from '../components/ui/RegistrationControls.jsx'
import CreateAccountScreen from '../features/authentication/screens/RegisterScreen.jsx'
import LoginScreen from '../features/authentication/screens/LoginScreen.jsx'
import VerifyEmailScreen from '../features/authentication/screens/VerifyEmailScreen.jsx'
import OrganisationDetailsScreen from '../features/organisation-onboarding/screens/OrganisationRegistrationScreen.jsx'
import PlanSelectionScreen from '../features/subscriptions/screens/SubscriptionSelectionScreen.jsx'
import WelcomeScreen from '../features/welcome/screens/WelcomeScreen.jsx'

function backStep(step) {
  const index = registrationSteps.findIndex(item => item.id === step)
  return registrationSteps[index - 1]?.id ?? 'landing'
}

export default function RegistrationNavigator({ onComplete }) {
  const [step, setStep] = useState('landing')
  const [state, setState] = useState(initialRegistration)
  const stepIndex = registrationSteps.findIndex(item => item.id === step)

  useEffect(() => {
    if (step === 'landing') return
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      setStep(backStep(step))
      return true
    })
    return () => listener.remove()
  }, [step])

  function apply(result, nextStep) {
    if (!result.state) return result.errors
    setState(result.state)
    if (nextStep) setStep(nextStep)
    return {}
  }

  const back = () => setStep(backStep(step))
  const choose = code => {
    if (state.organisation && state.emailVerified && previewPlans.some(plan => plan.code === code)) {
      setState({ ...state, selectedPlan: code })
      if (onComplete) onComplete()
    }
  }

  if (step === 'landing') {
    return <WelcomeScreen onSignIn={() => setStep('login')} onRegister={() => setStep('account')} />
  }

  let screen
  switch (step) {
    case 'login':
      screen = <LoginScreen onBack={back} />
      break
    case 'account':
      screen = <CreateAccountScreen account={state.account} onBack={back}
        onSubmit={values => apply(createPreviewAccount(state, values), 'verify')} />
      break
    case 'verify':
      screen = <VerifyEmailScreen email={state.account.email} challenge={state.challenge}
        verified={state.emailVerified} onBack={back} onResend={() => apply(resendPreviewCode(state))}
        onContinue={code => {
          if (state.emailVerified) {
            setStep('organisation')
            return {}
          }
          return apply(verifyPreviewEmail(state, code), 'organisation')
        }} />
      break
    case 'organisation':
      screen = <OrganisationDetailsScreen organisation={state.organisation} onBack={back}
        onSubmit={values => apply(registerPreviewOrganisation(state, values), 'plan')} />
      break
    case 'plan':
      screen = <PlanSelectionScreen organisation={state.organisation} selectedPlan={state.selectedPlan}
        onBack={back} onChoose={choose} />
      break
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Wordmark />
        {stepIndex >= 0 && <Text style={styles.preview}>Preview mode</Text>}
      </View>
      <ScrollView key={step} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {stepIndex >= 0 && (
          <View style={styles.progress} accessible accessibilityLabel={'Step ' + (stepIndex + 1) + ' of ' + registrationSteps.length}>
            {registrationSteps.map((item, index) => (
              <View key={item.id} style={[styles.progressPart, index <= stepIndex && styles.progressActive]} />
            ))}
          </View>
        )}
        <View style={styles.card}>{screen}</View>
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f7f5fb' },
  header: { backgroundColor: '#ffffff', borderBottomWidth: 1, borderColor: '#e6deed', paddingHorizontal: 16, minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  preview: { backgroundColor: '#f4e8ff', color: '#570593', borderRadius: 20, paddingVertical: 5, paddingHorizontal: 9, fontSize: 12 },
  content: { paddingHorizontal: 16, paddingVertical: 18, alignSelf: 'center', width: '100%', maxWidth: 640 },
  card: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e6deed', borderRadius: 18, padding: 19 },
  progress: { flexDirection: 'row', gap: 5, marginBottom: 15 },
  progressPart: { flex: 1, height: 5, backgroundColor: '#e6deed', borderRadius: 4 },
  progressActive: { backgroundColor: '#7000c7' },
})
