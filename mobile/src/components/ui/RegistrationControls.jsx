import { useState } from 'react'
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'

export const registrationStyles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '700', color: '#171524', letterSpacing: -0.7 },
  intro: { fontSize: 15, lineHeight: 22, color: '#595569', marginTop: 8, marginBottom: 20 },
  field: { marginBottom: 14 },
  label: { fontSize: 15, fontWeight: '600', color: '#171524', marginBottom: 6 },
  input: { minHeight: 48, paddingHorizontal: 12, borderWidth: 1, borderColor: '#c5bacd', borderRadius: 9, color: '#171524', backgroundColor: '#ffffff' },
  errorInput: { borderColor: '#9e1734' },
  error: { color: '#9e1734', fontSize: 13, marginTop: 4 },
  muted: { color: '#595569', fontSize: 13, lineHeight: 18 },
  success: { color: '#185d3a', backgroundColor: '#eaf7ed', padding: 12, borderRadius: 9, marginBottom: 14 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 18 },
  button: { minHeight: 46, borderRadius: 9, paddingHorizontal: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#7000c7' },
  buttonSecondary: { backgroundColor: '#f4eff8' },
  buttonDisabled: { opacity: 0.5 },
  buttonPressed: { opacity: 0.76 },
  buttonText: { fontSize: 14, fontWeight: '700', color: '#ffffff' },
  buttonTextSecondary: { color: '#392849' },
  checkbox: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 2, minHeight: 44 },
  checkboxMark: { width: 22, height: 22, borderRadius: 5, borderWidth: 1, borderColor: '#8a779a', alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: '#7000c7', borderColor: '#7000c7' },
  logo: { width: 156, height: 45 },
})

export function Wordmark() {
  return <Image source={require('../../../assets/images/logo/stoxa-horizontal.png')}
    style={registrationStyles.logo} resizeMode="contain" accessible accessibilityLabel="STOXA" />
}

export function Action({ children, onPress, secondary, disabled }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled} onPress={onPress} style={({ pressed }) => [
        registrationStyles.button, secondary && registrationStyles.buttonSecondary,
        disabled && registrationStyles.buttonDisabled, pressed && registrationStyles.buttonPressed,
      ]}>
      <Text style={[registrationStyles.buttonText, secondary && registrationStyles.buttonTextSecondary]}>{children}</Text>
    </Pressable>
  )
}

export function FormActions({ onBack, onContinue, continueLabel, disabled }) {
  return (
    <View style={registrationStyles.actions}>
      <Action onPress={onBack} secondary>Back</Action>
      <Action onPress={onContinue} disabled={disabled}>{continueLabel}</Action>
    </View>
  )
}

const keyboardTypes = { email: 'email-address', tel: 'phone-pad' }

export function RegistrationForm({ fields, initialValues = {}, terms, onBack, onSubmit, submitLabel }) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const styles = registrationStyles

  function change(name, value) {
    setValues(previous => ({ ...previous, [name]: value }))
    setErrors(previous => ({ ...previous, [name]: undefined, form: undefined }))
  }

  return (
    <>
      {fields.map(field => (
        <View key={field.name} style={styles.field}>
          <Text style={styles.label}>{field.label}{field.optional ? ' (optional)' : ''}</Text>
          <TextInput
            accessibilityLabel={field.label}
            placeholder={field.placeholder}
            placeholderTextColor="#706a7b"
            value={values[field.name] ?? ''}
            onChangeText={value => change(field.name, value)}
            keyboardType={keyboardTypes[field.type] ?? 'default'}
            autoCapitalize={field.name === 'countryCode' ? 'characters' : field.type ? 'none' : 'words'}
            autoCorrect={!field.type && field.name !== 'countryCode'}
            secureTextEntry={field.type === 'password'}
            maxLength={field.maxLength}
            style={[styles.input, errors[field.name] && styles.errorInput]}
          />
          {errors[field.name] && <Text style={styles.error} accessibilityLiveRegion="polite">{errors[field.name]}</Text>}
        </View>
      ))}
      {terms && (
        <>
          <Pressable accessibilityRole="checkbox" accessibilityLabel="Confirm terms acceptance for this preview"
            accessibilityState={{ checked: Boolean(values.termsAccepted) }}
            onPress={() => change('termsAccepted', !values.termsAccepted)} style={styles.checkbox}>
            <View style={[styles.checkboxMark, values.termsAccepted && styles.checkboxChecked]}>
              {values.termsAccepted && <Text style={styles.buttonText}>✓</Text>}
            </View>
            <Text style={[styles.muted, { flex: 1 }]}>Confirm terms acceptance for this preview</Text>
          </Pressable>
          {errors.termsAccepted && <Text style={styles.error} accessibilityLiveRegion="polite">{errors.termsAccepted}</Text>}
        </>
      )}
      {Object.values(errors).some(Boolean) && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {errors.form ?? 'Check the highlighted fields to continue.'}
        </Text>
      )}
      <FormActions onBack={onBack} onContinue={() => setErrors(onSubmit(values))} continueLabel={submitLabel} />
    </>
  )
}
