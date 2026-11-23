import { Text, View } from 'react-native'
import { Action, registrationStyles as styles } from '../../../components/ui/RegistrationControls.jsx'

export default function LandingScreen({ onStart, resume }) {
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>Set up your organisation</Text>
      <Text style={styles.intro}>Create an account, add your business details, and find a plan for your team.</Text>
      <Action onPress={onStart}>{resume ? 'Resume setup' : 'Get started'}</Action>
      <View style={{ marginTop: 12 }}>
        <Text style={styles.muted}>Use sample details in this preview.</Text>
      </View>
    </>
  )
}
