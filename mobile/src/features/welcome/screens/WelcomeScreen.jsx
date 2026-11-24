import { StyleSheet, View } from 'react-native'
import { Action } from '../../../components/ui/RegistrationControls.jsx'

export default function WelcomeScreen({ onSignIn, onRegister }) {
  return (
    <View style={styles.screen}>
      <View style={styles.actions}>
        <Action secondary onPress={onSignIn}>Sign In</Action>
        <Action onPress={onRegister}>Register</Action>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  actions: { width: '100%', maxWidth: 320, gap: 12 },
})
