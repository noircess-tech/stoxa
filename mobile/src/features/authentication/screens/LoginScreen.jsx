import { Text } from 'react-native'
import { Action, registrationStyles as styles } from '../../../components/ui/RegistrationControls.jsx'

export default function LoginScreen({ onBack }) {
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>Sign in to STOXA</Text>
      <Text style={styles.intro}>Sign-in is currently unavailable.</Text>
      <Action secondary onPress={onBack}>Back</Action>
    </>
  )
}
