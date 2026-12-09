import { Fingerprint, IdCard, KeyRound, Layers3, Monitor, ShieldCheck, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { adminPaths } from '../../../constants/routePaths.js'
import { canManageAdministrators } from '../../../constants/roles.js'
import DesktopAccount, { AccountValue } from '../../workspace/components/desktop/DesktopAccount.jsx'
import { desktopAdminRoleName } from '../../workspace/components/header/DesktopAdminBadge.jsx'
import { usePersonalisation } from '../../workspace/features/personalisation/usePersonalisation.js'
import { useWorkspaceText } from '../../workspace/i18n/useWorkspaceText.js'
import { formatPersonalDate } from '../../workspace/utils/formatPersonalDate.js'
import { accountName } from '../../workspace/utils/greeting.js'
import { getAdminDesktopModules } from '../config/adminDesktopApplications.js'
import { removeAdminProfilePhoto, saveAdminProfile, uploadAdminProfilePhoto } from '../services/adminAccountApi.js'
import SecuritySection from './SecuritySection.jsx'
import SignOutDialog from './SignOutDialog.jsx'
import { adminPhotoSource } from './adminPhotoSource.js'

export default function DesktopAdminAccount({ state, currentProfile, profileReady, photoRevision, onSaved, onSignOut, onPasswordChanged, loading, error, retry }) {
  const { preferences } = usePersonalisation()
  const t = useWorkspaceText()
  const role = desktopAdminRoleName(state.role)
  const platform = 'STOXA'
  const assignedApplications = getAdminDesktopModules(state).map(module => module.name).join(', ')
  const profile = currentProfile ? {
    ...currentProfile,
    name: accountName(currentProfile) || t('administrator'),
    initials: [currentProfile.firstName?.[0], currentProfile.lastName?.[0]].filter(Boolean).join('').toUpperCase(),
    context: [platform, role].filter(Boolean).join(' · '),
    publicId: currentProfile.adminId ?? state.adminId,
    emailVerified: state.status === 'authenticated',
    photoUrl: adminPhotoSource(currentProfile, photoRevision),
  } : null

  async function save(values) {
    if (!values.firstName || !values.lastName) return { form: t('nameRequired') }
    if (!/^\+?[\d ()-]{7,30}$/.test(values.phoneNumber)) return { phoneNumber: t('invalidPhone') }
    try {
      await onSaved(await saveAdminProfile(values, state.csrfToken))
      return {}
    } catch (cause) {
      return cause.code === 'USERNAME_ALREADY_REGISTERED'
        ? { username: 'That username is already in use. Choose another.' }
        : { form: cause.message }
    }
  }

  const photo = profileReady ? {
    upload: async file => onSaved(await uploadAdminProfilePhoto(file, state.csrfToken), { photoUpdated: true }),
    remove: async () => onSaved(await removeAdminProfilePhoto(state.csrfToken), { photoUpdated: true }),
  } : null

  return <DesktopAccount profile={profile} photo={photo} onSave={profileReady ? save : null}
    shortcuts={[
      { label: 'platform', value: platform, Icon: Layers3 },
      { label: 'role', value: role, Icon: ShieldCheck },
      { label: 'access', value: assignedApplications, Icon: KeyRound },
      { label: 'identity', value: profile?.publicId, Icon: Fingerprint },
    ]}
    status={<>
      {loading && <p role="status" className="mb-4 text-sm">{t('loadingAccount')}</p>}
      {error && <p role="alert" className="mb-4 text-sm">{error}{' '}
        <button type="button" className="desktop-button" onClick={retry}>{t('retry')}</button>
      </p>}
    </>}
    preferencesPath={adminPaths.preferences} settingsPath={adminPaths.settings}
    signOutDialog={props => <SignOutDialog {...props} desktop onConfirm={onSignOut} />}
    memberships={<section className="desktop-membership" aria-label={t('platformMembership')}>
      <h3 className="desktop-section-heading">{t('platformMembership')}</h3>
      <dl>
        <AccountValue icon={Layers3} label={t('platform')} value={platform} />
        <AccountValue icon={IdCard} label={t('accountId')} value={profile?.publicId} />
        <AccountValue icon={ShieldCheck} label={t('assignedRole')} value={role} />
        <AccountValue icon={KeyRound} label={t('administratorAccess')} value={assignedApplications} />
        <AccountValue icon={UserRound} label={t('membershipStatus')} value={profile?.status ? t(profile.status) : null} />
      </dl>
      {canManageAdministrators(state.role) && <Link to={adminPaths.administrators} className="desktop-button mt-4">{t('manageAdministrators')}</Link>}
    </section>}
    security={<>
      <SecuritySection desktop csrfToken={state.csrfToken} onPasswordChanged={onPasswordChanged} />
      <dl>
        <AccountValue icon={Monitor} label={t('currentSession')} value={state.sessionExpiresAt
          ? formatPersonalDate(state.sessionExpiresAt, preferences, { includeTime: true }) : t('currentDevice')}
          status={state.sessionExpiresAt ? t('expires') : undefined} />
      </dl>
    </>}
  />
}
