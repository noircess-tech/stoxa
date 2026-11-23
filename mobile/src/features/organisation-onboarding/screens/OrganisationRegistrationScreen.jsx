import { Text } from 'react-native'
import { organisationFields } from '../../../../../shared/onboarding/registration.mjs'
import { RegistrationForm, registrationStyles as styles } from '../../../components/ui/RegistrationControls.jsx'

export default function OrganisationDetailsScreen({ organisation, onBack, onSubmit }) {
  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>Register your organisation</Text>
      <Text style={styles.intro}>Enter the details for the business you’ll manage as Organisation Owner.</Text>
      <RegistrationForm fields={organisationFields} initialValues={organisation ?? {}}
        onBack={onBack} onSubmit={onSubmit} submitLabel="Continue to plans" />
    </>
  )
}
