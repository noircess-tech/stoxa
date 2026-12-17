import { useState } from 'react'
import { ScrollView, StyleSheet, Text, TextInput, View, KeyboardAvoidingView, Platform } from 'react-native'
import { Action, registrationStyles as regStyles } from '../../../components/ui/RegistrationControls.jsx'
import { ScreenHeader } from '../../../components/navigation/ScreenHeader.jsx'
import { useAuth } from '../../../context/AuthContext.jsx'

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f7f5fb' },
  content: { paddingHorizontal: 16, paddingVertical: 18, alignSelf: 'center', width: '100%', maxWidth: 640 },
  card: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e6deed', borderRadius: 18, padding: 19 },
  title: { fontSize: 24, fontWeight: '700', color: '#171524', letterSpacing: -0.5, marginBottom: 6 },
  intro: { fontSize: 14, lineHeight: 20, color: '#595569', marginBottom: 18 },
  field: { marginBottom: 14 },
  label: { fontSize: 14, fontWeight: '600', color: '#171524', marginBottom: 6 },
  input: { minHeight: 48, paddingHorizontal: 12, borderWidth: 1, borderColor: '#c5bacd', borderRadius: 9, color: '#171524', backgroundColor: '#ffffff' },
  errorInput: { borderColor: '#9e1734' },
  error: { color: '#9e1734', fontSize: 13, marginTop: 4, marginBottom: 10 },
  actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
})

export default function ChangePasswordScreen({ onBack }) {
  const { changePassword } = useAuth()
  const [values, setValues] = useState({ currentPassword: '', password: '', confirmPassword: '' })
  const [pending, setPending] = useState(false)
  const [formError, setFormError] = useState('')

  function validate() {
    if (!values.currentPassword) return 'Enter your current password.'
    if (values.password.length < 8) return 'Password must be at least 8 characters.'
    if (!/[A-Z]/.test(values.password) || !/[a-z]/.test(values.password) || !/[0-9]/.test(values.password) || !/[^A-Za-z0-9]/.test(values.password)) {
      return 'Password must include uppercase, lowercase, number, and symbol.'
    }
    if (values.password !== values.confirmPassword) return 'Passwords do not match.'
    return ''
  }

  async function handleSubmit(event) {
    if (event) event.preventDefault()
    const err = validate()
    if (err) { setFormError(err); return }
    setPending(true)
    setFormError('')
    try {
      await changePassword({ currentPassword: values.currentPassword, password: values.password })
      setValues({ currentPassword: '', password: '', confirmPassword: '' })
    } catch (cause) {
      setFormError(cause.code === 'CURRENT_PASSWORD_INVALID' ? 'The current password is incorrect.' : cause.message)
    } finally {
      setPending(false)
    }
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Change Password" onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.title}>Change Password</Text>
          <Text style={styles.intro}>Confirm your current password before setting a new one.</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Current password</Text>
            <TextInput
              placeholder="Current password"
              value={values.currentPassword}
              secureTextEntry
              onChangeText={text => setValues({ ...values, currentPassword: text })}
              style={[styles.input, formError && styles.errorInput]}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>New password</Text>
            <TextInput
              placeholder="New password"
              value={values.password}
              secureTextEntry
              onChangeText={text => setValues({ ...values, password: text })}
              style={[styles.input, formError && styles.errorInput]}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Confirm new password</Text>
            <TextInput
              placeholder="Confirm password"
              value={values.confirmPassword}
              secureTextEntry
              onChangeText={text => setValues({ ...values, confirmPassword: text })}
              style={[styles.input, formError && styles.errorInput]}
            />
          </View>

          {formError && <Text style={styles.error}>{formError}</Text>}

          <View style={styles.actions}>
            <Action secondary onPress={onBack}>Cancel</Action>
            <Action onPress={handleSubmit} disabled={pending}>
              {pending ? 'Updating…' : 'Update Password'}
            </Action>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
