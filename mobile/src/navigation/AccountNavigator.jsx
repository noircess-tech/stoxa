import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { ScreenHeader } from '../components/navigation/ScreenHeader.jsx'
import { registrationStyles as styles } from '../components/ui/RegistrationControls.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import ChangePasswordScreen from '../features/account/screens/ChangePasswordScreen.jsx'

const accountStyles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f7f5fb' },
  content: { paddingHorizontal: 16, paddingVertical: 18 },
  header: { marginBottom: 20 },
  title: { fontSize: 28, fontWeight: '700', color: '#171524', letterSpacing: -0.7 },
  intro: { fontSize: 15, lineHeight: 22, color: '#595569', marginTop: 8 },
  section: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#e6deed', borderRadius: 18, padding: 19, marginBottom: 16 },
  sectionTitle: { fontSize: 15, fontWeight: '600', color: '#171524', marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1, borderColor: '#f4eff8' },
  rowLast: { borderBottomWidth: 0 },
  rowLabel: { fontSize: 15, color: '#171524' },
  rowValue: { fontSize: 14, color: '#595569' },
  chevron: { color: '#8a779a' },
  logout: { marginTop: 24, flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoutText: { fontSize: 14, fontWeight: '600', color: '#9e1734' },
})

export default function AccountNavigator({ onBack, onChangePassword }) {
  const { user, logout } = useAuth()

  return (
    <KeyboardAvoidingView style={accountStyles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Account" onBack={onBack} />
      <ScrollView contentContainerStyle={accountStyles.content} keyboardShouldPersistTaps="handled">
        <View style={accountStyles.header}>
          <Text style={accountStyles.title}>Account</Text>
          <Text style={accountStyles.intro}>Manage your STOXA account settings.</Text>
        </View>

        <View style={accountStyles.section}>
          <Text style={accountStyles.sectionTitle}>Personal Account</Text>
          <View style={accountStyles.row}>
            <Text style={accountStyles.rowLabel}>Profile</Text>
            <Text style={accountStyles.rowValue}>Name, username and profile picture</Text>
            <Text style={accountStyles.chevron}>{'›'}</Text>
          </View>
          <View style={[accountStyles.row, accountStyles.rowLast]}>
            <Text style={accountStyles.rowLabel}>Account Information</Text>
            <Text style={accountStyles.rowValue}>{user?.identifier || 'Email and phone number'}</Text>
            <Text style={accountStyles.chevron}>{'›'}</Text>
          </View>
        </View>

        <View style={accountStyles.section}>
          <Text style={accountStyles.sectionTitle}>Security</Text>
          <TouchableOpacity
            style={[accountStyles.row, accountStyles.rowLast]}
            onPress={onChangePassword}
          >
            <Text style={accountStyles.rowLabel}>Change Password</Text>
            <Text style={accountStyles.rowValue}>Confirm current password before setting new</Text>
            <Text style={accountStyles.chevron}>{'›'}</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={accountStyles.logout} onPress={logout}>
          <Text style={accountStyles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
