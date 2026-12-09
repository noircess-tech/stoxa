import { useContext, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AtSign, Building2, ChevronRight, CircleUserRound, KeyRound, LogOut,
  Mail, Monitor, Phone, Settings2, ShieldCheck, SlidersHorizontal, UserRound,
} from 'lucide-react'
import Button from '../../../../components/ui/Button.jsx'
import { adminRoleLabels } from '../../../../constants/roles.js'
import { adminPaths, passwordResetPaths } from '../../../../constants/routePaths.js'
import { AuthContext } from '../../../../context/AuthContext.jsx'
import ProfileSection from '../../../administration/account/ProfileSection.jsx'
import { adminPhotoSource } from '../../../administration/account/adminPhotoSource.js'
import { isOnboardingPreview } from '../../../onboarding-preview/previewConfig.js'
import { accountSessions } from '../../config/navigation.config.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceMembership } from '../../hooks/useWorkspaceMembership.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import { accountName } from '../../utils/greeting.js'
import { useAccountMemberships } from '../../hooks/useAccountMemberships.js'
import AccountSignOutDialog from './AccountSignOutDialog.jsx'

function InitialsAvatar({ src, name, className = '' }) {
  const [failed, setFailed] = useState(false)
  const initials = name?.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join('') || '?'
  return (
    <span className={'grid shrink-0 place-items-center overflow-hidden rounded-full border border-accent/20 bg-surface text-heading ' + className}>
      {src && !failed
        ? <img src={src} alt="" className="size-full object-cover" onError={() => setFailed(true)} />
        : <span aria-hidden="true" className="font-semibold tracking-tight">{initials}</span>}
    </span>
  )
}

function AccountRow({ icon: Icon, label, detail, onClick, to, expanded, controls }) {
  const content = <>
    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface text-heading">
      <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
    </span>
    <span className="min-w-0 flex-1 text-left">
      <span className="block text-sm font-semibold text-heading">{label}</span>
      {detail && <span className="mt-0.5 block truncate text-xs text-body">{detail}</span>}
    </span>
    <ChevronRight size={18} strokeWidth={1.6} aria-hidden="true" className={'shrink-0 text-body transition-transform ' + (expanded ? 'rotate-90' : '')} />
  </>
  const classes = 'flex min-h-16 w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent sm:px-6'
  if (to) return <Link className={classes} to={to}>{content}</Link>
  return <button type="button" className={classes} onClick={onClick} aria-expanded={expanded} aria-controls={controls}>{content}</button>
}

function AccountSection({ title, children }) {
  return (
    <section className="workspace-frame workspace-account-section overflow-hidden rounded-panel">
      <h2 className="px-5 pb-2 pt-5 text-sm font-semibold tracking-[0.02em] text-heading sm:px-6">{title}</h2>
      <div className="divide-y divide-accent/12">{children}</div>
    </section>
  )
}

function Detail({ label, value, icon: Icon, verified }) {
  const t = useWorkspaceText()
  return (
    <div className="flex items-start gap-3 py-3 text-sm">
      <Icon size={18} strokeWidth={1.6} className="mt-0.5 shrink-0 text-body" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <dt className="text-xs text-body">{label}</dt>
        <dd className="mt-0.5 wrap-anywhere font-medium text-heading">{value || t('notAdded')}{verified && <span className="ml-2 text-xs text-body">{t('verified')}</span>}</dd>
      </div>
    </div>
  )
}

export default function AccountPage() {
  return <MobileAccount />
}

function MobileAccount() {
  const t = useWorkspaceText()
  const { account, demo, workspace, adminPreview } = useWorkspace()
  const { state: auth = {}, updateAccountDetails, changeProfilePhoto } = useContext(AuthContext) ?? {}
  const path = useWorkspaceNavigation()
  const membership = useWorkspaceMembership()
  const navigate = useNavigate()
  const location = useLocation()
  const base = path('account')
  const [section, field] = location.pathname.slice(base.length).split('/').filter(Boolean)
  const activePanel = section === 'memberships' ? 'membership' : section || null
  const setActivePanel = panel => navigate(panel ? base + '/' + (panel === 'membership' ? 'memberships' : panel) : base)
  const fields = { name: 'name', username: 'username', photo: 'photo', 'job-title': 'jobTitle', email: 'email', phone: 'phoneNumber' }
  const editor = fields[field] || null
  const editorRoutes = { name: 'profile/name', username: 'profile/username', photo: 'profile/photo', jobTitle: 'profile/job-title', email: 'information/email', phoneNumber: 'information/phone' }
  const { memberships, loading, error, retry } = useAccountMemberships()
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const isAdminPreview = !demo && (workspace.accessMode === 'ADMIN_PREVIEW' || Boolean(adminPreview))
  const adminRoleLabel = adminPreview?.role ? (adminRoleLabels[adminPreview.role] ?? adminPreview.role) : null
  const liveAccount = !demo && !isOnboardingPreview && Boolean(auth.account && auth.emailVerified)
  const name = accountName(account) || account?.email || t('account')
  const organisation = workspace.organisation
  const organisationName = membership.organisation || organisation.name
  const organisationLogo = organisation.logoUrl || (workspace.branding?.enabled ? workspace.branding.logoUrl : null)
  const profilePhoto = demo ? account?.photoUrl || account?.avatarUrl : adminPhotoSource(account)
  const membershipId = !demo && auth.signInSession?.organisationId === organisation.id
    ? auth.signInSession.membershipPublicId : null
  const togglePanel = panel => setActivePanel(panel)
  async function saveProfile(values) {
    const errors = await updateAccountDetails(values)
    if (Object.keys(errors).length) throw new Error(Object.values(errors)[0])
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 pb-8 sm:space-y-7">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-heading sm:text-4xl">{t(({ profile: 'profile', information: 'accountInformation', security: 'security', membership: 'memberships' })[activePanel] || 'account')}</h1>
        {activePanel && <Link to={base} className="text-sm font-medium text-heading">{t('backToAccount')}</Link>}
        {!activePanel && <Link to={path('account/settings')} aria-label={t('openSettings')}
          className="grid size-11 shrink-0 place-items-center rounded-xl text-heading transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent">
          <Settings2 size={21} strokeWidth={1.6} aria-hidden="true" />
        </Link>}
      </header>
      {!activePanel && <>

      <section className="flex flex-col items-center gap-2.5 py-2 text-center" aria-label={t('profile')}>
        <InitialsAvatar key={profilePhoto} src={profilePhoto} name={name} className="size-22 text-2xl sm:size-24" />
        <h2 className="max-w-full truncate text-xl font-semibold tracking-tight text-heading sm:text-2xl">{name}</h2>
        <p className="max-w-full truncate text-sm text-body">{account?.username ? '@' + account.username : t('usernameNotSet')}</p>
        {liveAccount && <Button variant="outline" className="mt-1 min-h-9 px-4 text-sm" onClick={() => setActivePanel('profile')}>{t('editProfile')}</Button>}
      </section>

      <section className="workspace-frame workspace-account-section rounded-panel p-4 sm:p-5" aria-label={isAdminPreview ? t('administrationIdentity') : t('organisationIdentity')}>
        <div className="flex items-center gap-3">
          <InitialsAvatar src={organisationLogo} name={organisationName} className="size-12 text-base" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-heading">{organisationName}</p>
            <p className="truncate text-xs text-body">
              {isAdminPreview
                ? [adminRoleLabel, t('internalEnvironment')].filter(Boolean).join(' · ')
                : (membership.role || t('roleNotAssigned'))}
            </p>
          </div>
          <button type="button" onClick={() => setActivePanel('membership')}
            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl text-body hover:bg-surface hover:text-heading focus-visible:outline-2 focus-visible:outline-accent"
            aria-label={isAdminPreview ? t('viewAccess') : t('viewMembership')}>
            <ChevronRight size={19} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </section>

      <AccountSection title={t('personalAccount')}>
        <AccountRow icon={UserRound} label={t('profile')} detail={t('nameUsernamePhoto')} onClick={() => togglePanel('profile')}
          expanded={activePanel === 'profile'} controls="organisation-account-detail" />
        <AccountRow icon={CircleUserRound} label={t('accountInformation')} detail={account?.email || t('accountDetails')}
          onClick={() => togglePanel('information')} expanded={activePanel === 'information'} controls="organisation-account-detail" />
        <AccountRow icon={ShieldCheck} label={t('security')} detail={t('passwordSessions')}
          onClick={() => togglePanel('security')} expanded={activePanel === 'security'} controls="organisation-account-detail" />
      </AccountSection>

      </>}
      {activePanel && ['profile', 'information', 'security'].includes(activePanel) && <section id="organisation-account-detail"
        className="workspace-frame workspace-account-section rounded-panel p-5 sm:p-6" aria-label={activePanel === 'profile' ? t('profileDetails') : activePanel === 'information' ? t('accountInformation') : t('security')}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-heading">{activePanel === 'profile' ? t('profile') : activePanel === 'information' ? t('accountInformation') : t('security')}</h2>
          <button type="button" onClick={() => setActivePanel(null)} className="cursor-pointer text-xs font-medium text-body hover:text-heading">{t('close')}</button>
        </div>
        {(['profile', 'information'].includes(activePanel) && liveAccount) && <ProfileSection key={location.pathname} profile={account}
          csrfToken={auth.csrfToken} serviceReady={Boolean(auth.csrfToken && updateAccountDetails)} verifiedSession={auth.emailVerified}
          onSaved={() => {}} sections={activePanel === 'profile' ? ['personal'] : ['contact']}
          organisationProfile saveProfileRequest={saveProfile} photoReady={Boolean(changeProfilePhoto && auth.signInSession?.sessionKind === 'AUTHENTICATED')}
          uploadPhotoRequest={changeProfilePhoto} removePhotoRequest={() => changeProfilePhoto(null)} routed selectedEditor={editor}
          onEditorChange={next => navigate(next ? base + '/' + editorRoutes[next] : base + '/' + section)} />}
        {activePanel === 'profile' && (!liveAccount
          ? <dl className="mt-4 divide-y divide-accent/12">
              <Detail icon={UserRound} label={t('name')} value={name} />
              <Detail icon={AtSign} label={t('username')} value={account?.username ? '@' + account.username : null} />
              <Detail icon={Phone} label={t('phone')} value={account?.phoneNumber} />
            </dl> : null)}
        {activePanel === 'information' && !editor && <>
          <dl className="mt-3 divide-y divide-accent/12">
            {account?.publicId && <Detail icon={CircleUserRound} label={t('accountId')} value={account.publicId} />}
            {isAdminPreview && adminPreview?.adminId && <Detail icon={ShieldCheck} label="Admin ID" value={adminPreview.adminId} />}
            {isAdminPreview && adminRoleLabel && <Detail icon={ShieldCheck} label={t('assignedRole')} value={adminRoleLabel} />}
            <Detail icon={Mail} label={t('emailAddress')} value={account?.email} verified={!demo && auth.emailVerified} />
            <Detail icon={Phone} label={t('phoneNumber')} value={account?.phoneNumber} />
            <Detail icon={AtSign} label={t('username')} value={account?.username ? '@' + account.username : null} />
          </dl>

        </>}
        {activePanel === 'security' && <div className="mt-4 divide-y divide-accent/12">
          {!demo && !isOnboardingPreview && <>
            <Link to={isAdminPreview ? adminPaths.forgotPassword : passwordResetPaths.request} className="flex min-h-14 items-center gap-3 py-3 text-sm font-medium text-heading hover:text-accent">
              <KeyRound size={18} strokeWidth={1.6} aria-hidden="true" /> {t('resetPassword')} <ChevronRight size={17} className="ml-auto" aria-hidden="true" />
            </Link>
            <Link to={path(accountSessions)} className="flex min-h-14 items-center gap-3 py-3 text-sm font-medium text-heading hover:text-accent">
              <Monitor size={18} strokeWidth={1.6} aria-hidden="true" /> {t('manageSessions')} <ChevronRight size={17} className="ml-auto" aria-hidden="true" />
            </Link>
          </>}
          {demo && <p className="py-3 text-sm text-body">Security settings are available in an authenticated account.</p>}
        </div>}
      </section>}

      {!activePanel && <AccountSection title={isAdminPreview ? t('administration') : t('organisation')}>
        <AccountRow icon={Building2} label={isAdminPreview ? t('administratorAccess') : t('organisationMembership')} detail={organisationName} onClick={() => togglePanel('membership')}
          expanded={activePanel === 'membership'} controls="organisation-membership-detail" />
      </AccountSection>}
      {activePanel === 'membership' && <section id="organisation-membership-detail" className="workspace-frame workspace-account-section rounded-panel p-5 sm:p-6" aria-label={isAdminPreview ? t('viewAccess') : t('viewMembership')}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-heading">{isAdminPreview ? t('administratorAccess') : t('organisationMembership')}</h2>
          <button type="button" onClick={() => setActivePanel(null)} className="cursor-pointer text-xs font-medium text-body hover:text-heading">{t('close')}</button>
        </div>
        {loading && <p role="status">{t('loadingMemberships')}</p>}
        {error && <button type="button" onClick={retry}>{t('retry')}</button>}
        {!field && memberships.filter(item => item.organisation.id !== organisation.id).map(item =>
          <AccountRow key={item.organisation.id} icon={Building2} label={item.organisation.name} detail={item.role}
            to={base + '/memberships/' + encodeURIComponent(item.organisation.id)} />)}
        {field && field !== organisation.id ? <dl>
          {memberships.filter(item => item.organisation.id === field).map(item => <Detail key={item.organisation.id} icon={Building2} label={item.organisation.name} value={item.role} />)}
        </dl> : <dl className="mt-3 divide-y divide-accent/12">
          {membershipId && <Detail icon={CircleUserRound} label={t('membershipId')} value={membershipId} />}
          {isAdminPreview && adminPreview?.adminId && <Detail icon={ShieldCheck} label="Admin ID" value={adminPreview.adminId} />}
          <Detail icon={Building2} label={t('organisation')} value={organisationName} />
          <Detail icon={ShieldCheck} label={t('assignedRole')} value={isAdminPreview ? adminRoleLabel : membership.role} />
          {!isAdminPreview && <Detail icon={UserRound} label={t('department')} value={membership.department} />}
          {!isAdminPreview && <Detail icon={Building2} label={t('branch')} value={membership.branch} />}
        </dl>}
        <Link to={path('organisation')} className="mt-4 inline-flex min-h-10 items-center text-sm font-medium text-heading hover:text-accent">{t('viewOrganisation')}</Link>
      </section>}

      {!activePanel && <><AccountSection title={t('yourExperience')}>
        <AccountRow icon={SlidersHorizontal} label={t('preferences')} detail={t('personalExperience')} to={path('account/preferences')} />
        <AccountRow icon={Settings2} label={t('settings')} detail={t('workspaceSettings')} to={path('account/settings')} />
      </AccountSection>

      {!demo && !isOnboardingPreview && <>
        <div className="border-t border-accent/12 pt-5">
          <button type="button" onClick={() => setConfirmSignOut(true)}
            className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-red-500 transition-colors hover:bg-red-500/8 focus-visible:outline-2 focus-visible:outline-red-500">
            <LogOut size={19} strokeWidth={1.6} aria-hidden="true" /> {t('signOut')}
          </button>
        </div>
        <AccountSignOutDialog open={confirmSignOut} onClose={() => setConfirmSignOut(false)} />
      </>}
      </>}
    </div>
  )
}
