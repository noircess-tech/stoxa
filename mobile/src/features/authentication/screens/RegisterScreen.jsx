import { Text } from 'react-native'
import { accountFields } from '../../../../../shared/onboarding/registration.mjs'
import { RegistrationForm, registrationStyles as styles } from '../../../components/ui/RegistrationControls.jsx'

export default function CreateAccountScreen({ account, onBack, onSubmit }) {
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>Create your account</Text>
      <Text style={styles.intro}>Enter your details to start registering your organisation.</Text>
      <RegistrationForm fields={accountFields} initialValues={account ?? {}}
        onBack={onBack} onSubmit={onSubmit} submitLabel="Continue to verification" terms />
    </>
  )
}
