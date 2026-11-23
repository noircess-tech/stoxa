import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { formatKes, previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { FormActions, registrationStyles as styles } from '../../../components/ui/RegistrationControls.jsx'

export default function PlanSelectionScreen({ organisation, selectedPlan, onBack, onChoose }) {
  const [choice, setChoice] = useState(selectedPlan ?? '')
  const savedPlan = previewPlans.find(plan => plan.code === selectedPlan && plan.code === choice)

  return (
    <>
      <Text accessibilityRole="header" style={styles.title}>Choose a plan</Text>
      <Text style={styles.intro}>Compare the proposed plans for {organisation.name}.</Text>
      <View accessibilityRole="radiogroup">
        {previewPlans.map(plan => (
          <Pressable key={plan.code} accessibilityRole="radio" accessibilityState={{ checked: plan.code === choice }}
            accessibilityLabel={[plan.name, formatKes(plan.monthlyPriceMinor) + ' per month per organisation',
              plan.includedUsers + ' users', plan.modules.join(', ')].join('. ')}
            onPress={() => setChoice(plan.code)} style={[local.card, plan.code === choice && local.selected]}>
            <View style={local.titleRow}>
              <Text style={local.name}>{plan.name}</Text>
              <View style={[local.radio, plan.code === choice && local.radioSelected]} />
            </View>
            <Text style={local.price}>{formatKes(plan.monthlyPriceMinor)}</Text>
            <Text style={styles.muted}>per month / organisation</Text>
            <Text style={local.included}>{plan.includedUsers} users · {plan.modules.length} modules</Text>
            <Text style={styles.muted}>{plan.modules.join(', ')}</Text>
          </Pressable>
        ))}
      </View>
      {savedPlan && <Text style={styles.success} accessibilityLiveRegion="polite">{savedPlan.name} selected for this preview.</Text>}
      <FormActions onBack={onBack} onContinue={() => onChoose(choice)}
        continueLabel="Save plan choice" disabled={!choice || Boolean(savedPlan)} />
    </>
  )
}

const local = StyleSheet.create({
  card: { padding: 13, borderRadius: 12, borderWidth: 1, borderColor: '#d2c7dd', marginBottom: 10 },
  selected: { borderColor: '#7000c7', backgroundColor: '#fcf7ff' },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: '#171524', fontWeight: '700', fontSize: 16 },
  price: { color: '#171524', fontWeight: '700', fontSize: 23, marginTop: 4 },
  included: { color: '#171524', fontWeight: '600', marginTop: 8, marginBottom: 3 },
  radio: { width: 17, height: 17, borderRadius: 9, borderWidth: 1, borderColor: '#9279a3' },
  radioSelected: { backgroundColor: '#7000c7', borderColor: '#7000c7' },
})
