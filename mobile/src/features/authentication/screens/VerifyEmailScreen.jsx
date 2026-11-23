import { useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { Action, FormActions, registrationStyles as styles } from '../../../components/ui/RegistrationControls.jsx'

export default function VerifyEmailScreen({ email, challenge, verified, onBack, onResend, onContinue }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function resend() {
    const errors = onResend()
    setCode('')
    setError(errors.code ?? '')
    setNotice(errors.code ? '' : 'A new preview code is ready.')
  }

  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>Verify your email</Text>
      <Text style={styles.intro}>Confirm the address you entered. {email}</Text>
      {verified ? (
        <Text style={styles.success} accessibilityLiveRegion="polite">Email verified in this preview.</Text>
      ) : (
        <>
          <View style={local.codeCard}>
            <Text style={local.codeLabel}>Preview verification code</Text>
            <Text style={local.code}>{challenge.code}</Text>
            <Text style={styles.muted}>Use this code to try out verification.</Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Six-digit code</Text>
            <TextInput value={code} accessibilityLabel="Six-digit code" keyboardType="number-pad"
              onChangeText={value => {
                setCode(value.replace(/\D/g, '').slice(0, 6))
                setError('')
              }}
              style={[styles.input, error && styles.errorInput]} maxLength={6} />
            {error && <Text style={styles.error} accessibilityLiveRegion="polite">{error}</Text>}
          </View>
          <Action secondary onPress={resend}>Get a new preview code</Action>
          {notice && <Text style={local.notice} accessibilityLiveRegion="polite">{notice}</Text>}
        </>
      )}
      <FormActions onBack={onBack} onContinue={() => setError(onContinue(code).code ?? '')}
        continueLabel={verified ? 'Continue to organisation' : 'Verify email'} />
    </>
  )
}

const local = StyleSheet.create({
  codeCard: { backgroundColor: '#f6ecff', borderRadius: 10, padding: 13, marginBottom: 15 },
  codeLabel: { fontWeight: '600', color: '#4d0c75' },
  code: { fontSize: 25, letterSpacing: 4, fontWeight: '700', color: '#4d0c75', marginVertical: 4 },
  notice: { color: '#595569', marginTop: 8, fontSize: 13 },
})
