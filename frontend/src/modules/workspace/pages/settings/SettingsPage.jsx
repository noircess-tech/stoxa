import { KeyRound, LayoutGrid, MonitorSmartphone, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/PageHeader.jsx'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'

function SettingsCard({ icon: Icon, label, description, to }) {
  return (
    <Link
      to={to}
      className="flex min-h-16 w-full items-center gap-4 rounded-panel border border-accent/10 p-4 sm:p-5 text-left transition-colors hover:bg-panel/50 hover:border-accent/40 focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-accent">
        <Icon size={20} strokeWidth={1.6} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-heading">{label}</span>
        <p className="mt-0.5 text-sm text-body">{description}</p>
      </div>
      <span className="shrink-0 text-body" aria-hidden="true">›</span>
    </Link>
  )
}

function SettingsSection({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-body/80">{title}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  )
}

export default function SettingsPage() {
  const path = useWorkspaceNavigation()

  return (
    <div className="space-y-7 max-w-2xl">
      <PageHeader icon="settings" title="Settings" description="Manage your workspace experience and account security." />
      <div className="space-y-6">
        <SettingsSection title="Workspace">
          <SettingsCard
            icon={SlidersHorizontal}
            label="Preferences"
            description="Personalise your workspace appearance, layout, and behaviour."
            to={path('preferences')}
          />
          <SettingsCard
            icon={LayoutGrid}
            label="Application menu layouts"
            description="Choose Grid View or List View for each application menu."
            to={path('preferences') + '#application-layouts'}
          />
        </SettingsSection>

        <SettingsSection title="Security">
          <SettingsCard
            icon={KeyRound}
            label="Password"
            description="Change your account password."
            to={path('account/security/password')}
          />
          <SettingsCard
            icon={ShieldCheck}
            label="Two-factor authentication"
            description="Add an extra verification step when signing in."
            to={path('security/mfa')}
          />
          <SettingsCard
            icon={MonitorSmartphone}
            label="Active sessions"
            description="Review where your account is signed in and end sessions you do not recognise."
            to={path('security/sessions')}
          />
          <SettingsCard
            icon={MonitorSmartphone}
            label="Login history & trusted devices"
            description="View recent sign-in activity and the devices you trust."
            to={path('security/sessions')}
          />
        </SettingsSection>
      </div>
    </div>
  )
}
