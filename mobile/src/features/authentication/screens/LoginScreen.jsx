import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native'
import { Action, registrationStyles as styles } from '../../../components/ui/RegistrationControls.jsx'
import { useAuth } from '../../../context/AuthContext.jsx'

const screenStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f7f5fb' },
  content: { paddingHorizontal: 16, paddingVertical: 18, alignSelf: 'center', width: '100%', maxWidth: 640 },
  card: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e6deed', borderRadius: 18, padding: 19 },
  title: { fontSize: 28, fontWeight: '700', color: '#171524', letterSpacing: -0.7 },
  intro: { fontSize: 15, lineHeight: 22, color: '#595569', marginTop: 8, marginBottom: 20 },
  field: { marginBottom: 14 },
  label: { fontSize: 15, fontWeight: '600', color: '#171524', marginBottom: 6 },
  input: { minHeight: 48, paddingHorizontal: 12, borderWidth: 1, borderColor: '#c5bacd', borderRadius: 9, color: '#171524', backgroundColor: '#ffffff' },
  errorInput: { borderColor: '#9e1734' },
  error: { color: '#9e1734', fontSize: 13, marginTop: 4 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
})

export default function LoginScreen({ onBack }) {
  const { login, error, setError, isAuthenticated } = useAuth()
  const [values, setValues] = useState({ identifier: '', password: '' })
  const [pending, setPending] = useState(false)

  if (isAuthenticated) return null

  async function handleSubmit(event) {
    if (event) event.preventDefault()
    setError(null)
    setPending(true)
    try {
      await login(values.identifier, values.password)
    } catch (cause) {
      setError(cause.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <KeyboardAvoidingView style={screenStyles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={screenStyles.content} keyboardShouldPersistTaps="handled">
        <View style={screenStyles.card}>
          <Text accessibilityRole="header" style={screenStyles.title}>Sign in to STOXA</Text>
          <Text style={screenStyles.intro}>Enter your details to continue.</Text>

          <View style={screenStyles.field}>
            <Text style={screenStyles.label}>Username or email</Text>
            <TextInput
              accessibilityLabel="Username or email"
              placeholder="Username or email"
              value={values.identifier}
              onChangeText={text => setValues({ ...values, identifier: text })}
              autoCapitalize="none"
              autoCorrect={false}
              style={[screenStyles.input, error && screenStyles.errorInput]}
            />
          </View>

          <View style={screenStyles.field}>
            <Text style={screenStyles.label}>Password</Text>
            <TextInput
              accessibilityLabel="Password"
              placeholder="Password"
              value={values.password}
              secureTextEntry
              onChangeText={text => setValues({ ...values, password: text })}
              autoCapitalize="none"
              autoCorrect={false}
              style={[screenStyles.input, error && screenStyles.errorInput]}
            />
          </View>

          {error && <Text style={screenStyles.error}>{error}</Text>}

          <View style={screenStyles.actions}>
            <Action secondary onPress={onBack}>Back</Action>
            <Action onPress={handleSubmit} disabled={pending}>
              {pending ? 'Signing in…' : 'Sign in'}
            </Action>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
