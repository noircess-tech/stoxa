import { usePersonalisation } from '../features/personalisation/usePersonalisation.js'

const labels = {
  en: {
    home: 'Home', space: 'Space', work: 'Work', account: 'Account',
    settings: 'Settings', preferences: 'Preferences', profile: 'Profile', security: 'Security',
    personalAccount: 'Personal Account', organisation: 'Organisation', administration: 'Administration',
    yourExperience: 'Your Experience', accountInformation: 'Account information',
    editProfile: 'Edit profile', usernameNotSet: 'Username not set',
    organisationMembership: 'Organisation membership', administratorAccess: 'Administrator access',
    assignedRole: 'Assigned role', department: 'Department', branch: 'Branch',
    membershipId: 'Membership ID', accountId: 'Account ID', name: 'Name', username: 'Username',
    email: 'Email', emailAddress: 'Email address', phone: 'Phone', phoneNumber: 'Phone number',
    passwordSessions: 'Password and active sessions', currentSession: 'Current session',
    profileDetails: 'Profile details', accountDetails: 'Your account details',
    organisationIdentity: 'Organisation identity', administrationIdentity: 'Administration identity',
    viewMembership: 'View organisation membership details', viewAccess: 'View administrator access details',
    openSettings: 'Open Settings', openAccount: 'Open Account', openAdminAccount: 'Open admin account',
    openSearch: 'Open workspace search', searchApps: 'Search apps and destinations…',
    searchDemo: 'Search apps and sample records…', openNotifications: 'Open Notifications', unread: 'unread',
    skipContent: 'Skip to workspace content', signOut: 'Sign out',
    close: 'Close', resetPassword: 'Reset password', manageSessions: 'Manage active sessions',
    viewOrganisation: 'View organisation details', editContact: 'Edit contact details',
    personalExperience: 'Personalise your STOXA experience', workspaceSettings: 'Workspace and application settings',
    notAdded: 'Not added', verified: 'Verified', notAvailable: 'Unavailable',
    roleNotAssigned: 'Role not assigned', manageAdministrators: 'Manage administrators',
    backToAccount: 'Back to Account', currentDevice: 'You are signed in on this device.',
    nameUsernamePhone: 'Name, username and phone', nameUsernamePhoto: 'Name, username and profile picture',
    emailAndPhone: 'Email address and phone number', passwordAndSession: 'Password and current session',
  },
  sw: {
    home: 'Nyumbani', space: 'Space', work: 'Kazi', account: 'Akaunti',
    settings: 'Mipangilio', preferences: 'Mapendeleo', profile: 'Wasifu', security: 'Usalama',
    personalAccount: 'Akaunti Binafsi', organisation: 'Shirika', administration: 'Usimamizi',
    yourExperience: 'Matumizi Yako', accountInformation: 'Taarifa za akaunti',
    editProfile: 'Hariri wasifu', usernameNotSet: 'Jina la mtumiaji halijawekwa',
    organisationMembership: 'Uanachama wa shirika', administratorAccess: 'Ufikiaji wa msimamizi',
    assignedRole: 'Wajibu uliopewa', department: 'Idara', branch: 'Tawi',
    membershipId: 'Kitambulisho cha uanachama', accountId: 'Kitambulisho cha akaunti', name: 'Jina', username: 'Jina la mtumiaji',
    email: 'Barua pepe', emailAddress: 'Anwani ya barua pepe', phone: 'Simu', phoneNumber: 'Nambari ya simu',
    passwordSessions: 'Nenosiri na vipindi vinavyoendelea', currentSession: 'Kipindi cha sasa',
    profileDetails: 'Maelezo ya wasifu', accountDetails: 'Maelezo ya akaunti yako',
    organisationIdentity: 'Utambulisho wa shirika', administrationIdentity: 'Utambulisho wa usimamizi',
    viewMembership: 'Tazama maelezo ya uanachama wa shirika', viewAccess: 'Tazama maelezo ya ufikiaji wa msimamizi',
    openSettings: 'Fungua Mipangilio', openAccount: 'Fungua Akaunti', openAdminAccount: 'Fungua akaunti ya msimamizi',
    openSearch: 'Fungua utafutaji wa eneo la kazi', searchApps: 'Tafuta programu na maeneo…',
    searchDemo: 'Tafuta programu na rekodi za mfano…', openNotifications: 'Fungua Arifa', unread: 'hazijasomwa',
    skipContent: 'Ruka hadi maudhui ya eneo la kazi', signOut: 'Ondoka',
    close: 'Funga', resetPassword: 'Weka upya nenosiri', manageSessions: 'Dhibiti vipindi vinavyoendelea',
    viewOrganisation: 'Tazama maelezo ya shirika', editContact: 'Hariri maelezo ya mawasiliano',
    personalExperience: 'Binafsisha matumizi yako ya STOXA', workspaceSettings: 'Mipangilio ya eneo la kazi na programu',
    notAdded: 'Haijaongezwa', verified: 'Imethibitishwa', notAvailable: 'Haipatikani',
    roleNotAssigned: 'Wajibu haujawekwa', manageAdministrators: 'Dhibiti wasimamizi',
    backToAccount: 'Rudi kwenye Akaunti', currentDevice: 'Umeingia kwenye kifaa hiki.',
    nameUsernamePhone: 'Jina, jina la mtumiaji na simu', nameUsernamePhoto: 'Jina, jina la mtumiaji na picha ya wasifu',
    emailAndPhone: 'Anwani ya barua pepe na nambari ya simu', passwordAndSession: 'Nenosiri na kipindi cha sasa',
  },
}

export function useWorkspaceText() {
  const { preferences } = usePersonalisation()
  const language = preferences.language === 'sw' ? 'sw' : 'en'
  return key => labels[language][key] ?? labels.en[key] ?? key
}
