import { Building2, Fingerprint, IdCard, KeyRound, Layers3, Monitor, ShieldCheck, UserRound } from 'lucide-react'
import { useContext } from 'react'
import { Link } from 'react-router-dom'
import { passwordResetPaths } from '../../../../constants/routePaths.js'
import { AuthContext } from '../../../../context/AuthContext.jsx'
import { validateAccountProfile } from '../../../authentication/validation/registerSchema.js'
import { isOnboardingPreview } from '../../../onboarding-preview/previewConfig.js'
import DesktopAccount, { AccountValue } from '../../components/desktop/DesktopAccount.jsx'
import { accountSessions } from '../../config/navigation.config.js'
import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import { useAccountMemberships } from '../../hooks/useAccountMemberships.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceMembership } from '../../hooks/useWorkspaceMembership.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import { accountName } from '../../utils/greeting.js'
import AccountSignOutDialog from './AccountSignOutDialog.jsx'
import { adminPhotoSource } from '../../../administration/account/adminPhotoSource.js'

export default function DesktopOrganisationAccount() {
  const t = useWorkspaceText()
  const { account, workspace, demo } = useWorkspace()
  const { state: auth = {}, updateAccountDetails, changeProfilePhoto } = useContext(AuthContext) ?? {}
  const { memberships, loading, error, retry } = useAccountMemberships()
  const membership = useWorkspaceMembership()
  const path = useWorkspaceNavigation()
  const canViewOrganisation = useApplicationAccess().some(app => app.id === 'organisation' && app.canOpen)
  const organisation = workspace.organisation
  const live = !demo && !isOnboardingPreview
  const current = memberships.find(item => item.organisation.id === organisation.id)
  const matchingSession = auth.signInSession?.organisationId === organisation.id
  const role = membership.role || current?.role
  const membershipId = current?.publicId || (matchingSession ? auth.signInSession.membershipPublicId : null)
  const other = memberships.filter(item => item.organisation.id !== organisation.id)
  const profile = {
    ...account,
    name: accountName(account) || account?.email || t('account'),
    context: [organisation.name, role].filter(Boolean).join(' · '),
    initials: [account?.firstName?.[0], account?.lastName?.[0]].filter(Boolean).join('').toUpperCase(),
    jobTitle: account?.jobTitle ?? '',
    photoUrl: live ? adminPhotoSource(account) : account?.photoUrl || account?.avatarUrl,
    emailVerified: live && auth.emailVerified,
  }
  const shortcuts = [
    { label: 'organisation', value: [organisation.name, organisation.publicId].filter(Boolean).join(' · '), Icon: Building2 },
    { label: 'role', value: role, Icon: ShieldCheck },
    { label: 'department', value: membership.department, Icon: Layers3 },
    { label: 'identity', value: profile.publicId, Icon: Fingerprint },
  ]

  async function save(values) {
    const errors = validateAccountProfile(values)
    return Object.keys(errors).length ? errors : updateAccountDetails(values)
  }

  const editable = Boolean(live && auth.emailVerified && auth.csrfToken && updateAccountDetails)
  const photo = editable && changeProfilePhoto && auth.signInSession?.sessionKind === 'AUTHENTICATED'
    ? { upload: changeProfilePhoto, remove: () => changeProfilePhoto(null) } : null

  return <DesktopAccount profile={profile} shortcuts={shortcuts} photo={photo} onSave={editable ? save : null}
    preferencesPath={path('preferences')} settingsPath={path('settings')}
    signOutDialog={live ? props => <AccountSignOutDialog {...props} desktop /> : null}
    memberships={<>
      {loading && <p role="status" className="mb-3 text-sm">{t('loadingMemberships')}</p>}
      {error && <p role="alert" className="mb-3 text-sm">{t('membershipLoadError')}{' '}
        <button type="button" className="desktop-button" onClick={retry}>{t('retry')}</button>
      </p>}
      <section aria-label={organisation.name} className="desktop-membership">
        <h3 className="desktop-section-heading">{organisation.name}</h3>
        <dl>
          <AccountValue icon={Building2} label={t('organisationIdentity')} value={organisation.publicId || organisation.name} />
          <AccountValue icon={ShieldCheck} label={t('assignedRole')} value={role} />
          <AccountValue icon={Layers3} label={t('department')} value={membership.department} />
          {membership.branch && <AccountValue icon={Building2} label={t('branch')} value={membership.branch} />}
          {membershipId && <AccountValue icon={IdCard} label={t('membershipId')} value={membershipId} />}
          {live && <AccountValue icon={UserRound} label={t('membershipStatus')} value={current?.status ? t(current.status) : t('ACTIVE')} />}
        </dl>
        {canViewOrganisation && <Link to={path('organisation')} className="desktop-button mt-3">{t('viewOrganisation')}</Link>}
      </section>
      {other.map(item => <section key={item.organisation.id} className="desktop-membership" aria-label={item.organisation.name}>
        <h3 className="desktop-section-heading">{item.organisation.name}</h3>
        <dl>
          <AccountValue icon={Building2} label={t('organisationIdentity')} value={item.organisation.publicId || item.organisation.name} />
          <AccountValue icon={ShieldCheck} label={t('assignedRole')} value={item.role} />
          {item.publicId && <AccountValue icon={IdCard} label={t('membershipId')} value={item.publicId} />}
          <AccountValue icon={UserRound} label={t('membershipStatus')} value={t(item.status)} />
        </dl>
      </section>)}
    </>}
    security={live ? <ul className="desktop-security-links">
      <li><Link to={passwordResetPaths.request}><KeyRound size={20} strokeWidth={1.6} aria-hidden="true" />{t('changePassword')}</Link></li>
      <li><Link to={path(accountSessions)}><Monitor size={20} strokeWidth={1.6} aria-hidden="true" />{t('activeSessions')}</Link></li>
    </ul> : <p className="py-3 text-sm">{t('signInForSecurity')}</p>}
  />
}
