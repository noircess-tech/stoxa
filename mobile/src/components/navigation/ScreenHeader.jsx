import { Pressable, StyleSheet, Text, View } from 'react-native'
import { registrationStyles as styles } from '../ui/RegistrationControls.jsx'

export default function ScreenHeader({ title, onBack }) {
  return (
    <View style={styles.headerContainer}>
      {onBack ? (
        <Pressable onPress={onBack} style={styles.backButton}>
          <Text style={styles.backText}>&lt;</Text>
        </Pressable>
      ) : null}
      <Text style={styles.title}>{title}</Text>
      {onBack ? <View style={styles.spacer} /> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  headerContainer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#ffffff', borderBottomWidth: 1, borderColor: '#e6deed' },
  backButton: { padding: 8 },
  backText: { fontSize: 20, color: '#7000c7' },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: '#171524', textAlign: 'center' },
  spacer: { width: 44 },
})
