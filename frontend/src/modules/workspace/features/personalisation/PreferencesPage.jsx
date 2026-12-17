import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, CalendarDays, ChevronRight, Clock3, Contrast,
  Globe2, Grid2X2, Languages, Layers3, LayoutList, Mail, Moon, RotateCcw,
  SlidersHorizontal, Sparkles, Sun, Volume2,
} from 'lucide-react'
import DesktopPreferences from '../../components/desktop/DesktopPreferences.jsx'
import { useDesktopWorkspace } from '../../layouts/useDesktopWorkspace.js'
import { usePersonalisation } from './usePersonalisation.js'

const copy = {
  en: {
    title: 'Preferences', description: 'Personalise your STOXA experience.',
    advancedAppearance: 'Display options', appearance: 'Appearance', region: 'Language & Region', workspace: 'Workspace',
    notifications: 'Notifications', accessibility: 'Accessibility',
    theme: 'Interface theme', glass: 'Raised glass surfaces', transparency: 'Transparency effects',
    animations: 'Interface animations', density: 'Display density', language: 'Display language',
    timezone: 'Time zone', date: 'Date format', time: 'Time format', landing: 'Default landing page',
    layout: 'Application layout', email: 'Email notifications', sounds: 'Notification sounds',
    contrast: 'High contrast', reset: 'Reset preferences', light: 'Light', dark: 'Dark',
    comfortable: 'Comfortable', compact: 'Compact', automatic: 'Automatic', home: 'Home',
    space: 'Space', last: 'Last visited', grid: 'Grid', list: 'List',
    currentDevice: 'Changes are saved on this device.',
    languageCoverage: 'Account, Preferences and workspace navigation support Kiswahili. Other application pages remain in English.',
    emailUnavailable: 'Email delivery controls require account preference support. Essential account and security emails continue to arrive.',
    soundsUnavailable: 'Notification sounds are not available yet.',
    resetTitle: 'Reset your preferences?',
    resetDescription: 'This will restore your default appearance, region, workspace, notification and accessibility choices on this device.',
    cancel: 'Cancel', confirm: 'Reset preferences', back: 'Back to Account',
  },
  sw: {
    title: 'Mapendeleo', description: 'Binafsisha matumizi yako ya STOXA.',
    advancedAppearance: 'Chaguo za mwonekano', appearance: 'Mwonekano', region: 'Lugha na Eneo', workspace: 'Eneo la kazi',
    notifications: 'Arifa', accessibility: 'Ufikivu',
    theme: 'Mandhari ya kiolesura', glass: 'Nyuso za glasi zilizoinuliwa', transparency: 'Athari za uwazi',
    animations: 'Uhuishaji wa kiolesura', density: 'Msongamano wa mwonekano', language: 'Lugha ya kuonyesha',
    timezone: 'Saa za eneo', date: 'Muundo wa tarehe', time: 'Muundo wa saa', landing: 'Ukurasa wa kuanzia',
    layout: 'Mpangilio wa programu', email: 'Arifa za barua pepe', sounds: 'Sauti za arifa',
    contrast: 'Utofautishaji wa juu', reset: 'Weka upya mapendeleo', light: 'Angavu', dark: 'Giza',
    comfortable: 'Wastani', compact: 'Finyu', automatic: 'Otomatiki', home: 'Nyumbani',
    space: 'Space', last: 'Uliotembelea mwisho', grid: 'Gridi', list: 'Orodha',
    currentDevice: 'Mabadiliko yanahifadhiwa kwenye kifaa hiki.',
    languageCoverage: 'Akaunti, Mapendeleo na urambazaji wa eneo la kazi vina Kiswahili. Kurasa nyingine za programu bado zina Kiingereza.',
    emailUnavailable: 'Mipangilio ya barua pepe inahitaji usaidizi wa mapendeleo ya akaunti. Barua pepe muhimu za usalama zitaendelea kufika.',
    soundsUnavailable: 'Sauti za arifa bado hazipatikani.',
    resetTitle: 'Weka upya mapendeleo yako?',
    resetDescription: 'Hii itarejesha mipangilio chaguomsingi ya mwonekano, eneo, sehemu ya kazi, arifa na ufikivu kwenye kifaa hiki.',
    cancel: 'Ghairi', confirm: 'Weka upya mapendeleo', back: 'Rudi kwenye Akaunti',
  },
}

function Section({ title, children }) {
  return (
    <section aria-label={title} className="space-y-3">
      <h2 className="px-1 text-sm font-semibold uppercase tracking-[.12em] text-body">{title}</h2>
      <div className="workspace-preference-group overflow-hidden rounded-panel border border-(--workspace-line)">
        {children}
      </div>
    </section>
  )
}

function Row({ icon: Icon, label, description, children }) {
  return (
    <div className="workspace-preference-row flex min-h-17 flex-wrap items-center gap-4 px-4 py-3 sm:px-5">
      <Icon className="size-5 shrink-0 text-heading" strokeWidth={1.6} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-heading">{label}</p>
        {description && <p className="mt-0.5 text-xs leading-relaxed text-body">{description}</p>}
      </div>
      {children}
    </div>
  )
}

function Switch({ label, checked, onChange, disabled = false }) {
  return <button type="button" role="switch" aria-label={label} aria-checked={checked}
    disabled={disabled} onClick={() => onChange(!checked)}
    className={'relative h-7 w-12 shrink-0 rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40 ' +
      (checked ? 'border-heading bg-heading' : 'border-(--workspace-line) bg-surface')}>
    <span aria-hidden="true" className={'absolute top-0.5 size-5 rounded-full transition-transform ' +
      (checked ? 'left-0.5 translate-x-5 bg-canvas' : 'left-0.5 translate-x-0 bg-heading')} />
  </button>
}

function Segmented({ label, value, options, onChange }) {
  return <div role="group" aria-label={label} className="inline-flex rounded-full border border-(--workspace-line) bg-surface p-1">
    {options.map(({ value: option, label: text, icon: Icon }) => <button key={option} type="button"
      aria-label={text} aria-pressed={value === option} title={text} onClick={() => onChange(option)}
      className={'grid size-9 place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ' +
        (value === option ? 'bg-heading text-canvas' : 'text-body hover:text-heading')}>
      <Icon className="size-4.5" strokeWidth={1.7} aria-hidden="true" />
    </button>)}
  </div>
}

function Select({ label, value, options, onChange }) {
  return <select aria-label={label} value={value} onChange={event => onChange(event.target.value)}
    className="min-h-10 max-w-[12rem] cursor-pointer rounded-control border border-(--workspace-line) bg-canvas px-3 text-sm text-heading focus-visible:outline-2 focus-visible:outline-accent">
    {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
  </select>
}

function ResetDialog({ open, onClose, onConfirm, t }) {
  const dialogRef = useRef(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return <dialog ref={dialogRef} aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose() }}
    className="workspace-dialog fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-panel border p-6 text-body">
    <RotateCcw className="size-6 text-heading" strokeWidth={1.6} aria-hidden="true" />
    <h2 id={titleId} className="mt-4 text-xl font-semibold text-heading">{t.resetTitle}</h2>
    <p className="mt-2 text-sm leading-relaxed">{t.resetDescription}</p>
    <div className="mt-6 flex justify-end gap-3">
      <button type="button" onClick={onClose} className="workspace-button-secondary min-h-10 rounded-control border px-4 text-sm font-medium">{t.cancel}</button>
      <button type="button" onClick={onConfirm} className="workspace-button-primary min-h-10 rounded-control border px-4 text-sm font-medium">{t.confirm}</button>
    </div>
  </dialog>
}

export default function PreferencesPage({ accountPath, spaceAvailable = true, demo = false }) {
  const { preferences, setPreference, resetPreferences, saveError } = usePersonalisation()
  const [confirmReset, setConfirmReset] = useState(false)
  const desktop = useDesktopWorkspace()
  const t = copy[preferences.language] ?? copy.en
  const change = (name, value) => setPreference(name, value)

  return <div className="mx-auto max-w-3xl space-y-9 pb-8">
    <header>
      <Link to={accountPath} aria-label={t.back}
        className="mb-6 inline-flex min-h-10 items-center gap-2 rounded-control text-sm font-medium text-body hover:text-heading focus-visible:outline-2 focus-visible:outline-accent">
        <ArrowLeft className="size-4" aria-hidden="true" />{t.back}
      </Link>
      <h1 className="text-4xl font-semibold tracking-tight text-heading">{t.title}</h1>
      <p className="mt-2 text-sm text-body">{t.description}</p>
      <p className="mt-3 text-xs text-body">{demo ? 'Changes last for this demo session.' : t.currentDevice}</p>
      {saveError && <p role="alert" className="mt-3 text-sm text-red-400">{saveError}</p>}
    </header>

    {desktop && <DesktopPreferences />}
    <Section title={desktop ? t.advancedAppearance : t.appearance}>
      {!desktop && <><Row icon={Sun} label={t.theme}><Segmented label={t.theme} value={preferences.theme}
        options={[{ value: 'light', label: t.light, icon: Sun }, { value: 'dark', label: t.dark, icon: Moon }]}
        onChange={value => change('theme', value)} /></Row>
      <Row icon={Layers3} label={t.glass}><Switch label={t.glass} checked={preferences.raisedGlass}
        onChange={value => change('raisedGlass', value)} /></Row></>}
      <Row icon={Sparkles} label={t.transparency}><Switch label={t.transparency} checked={preferences.transparency}
        disabled={!preferences.raisedGlass} onChange={value => change('transparency', value)} /></Row>
      {!desktop && <Row icon={SlidersHorizontal} label={t.animations}><Switch label={t.animations} checked={!preferences.reduceMotion}
        onChange={value => change('reduceMotion', !value)} /></Row>}
      <Row icon={LayoutList} label={t.density}><Select label={t.density} value={preferences.displayDensity}
        options={[{ value: 'comfortable', label: t.comfortable }, { value: 'compact', label: t.compact }]}
        onChange={value => change('displayDensity', value)} /></Row>
    </Section>

    <Section title={t.region}>
      {!desktop && <Row icon={Languages} label={t.language} description={t.languageCoverage}><Select label={t.language} value={preferences.language}
        options={[{ value: 'en', label: 'English' }, { value: 'sw', label: 'Kiswahili' }]}
        onChange={value => change('language', value)} /></Row>}
      <Row icon={Globe2} label={t.timezone}><Select label={t.timezone} value={preferences.timeZone}
        options={[{ value: 'auto', label: t.automatic }, { value: 'Africa/Nairobi', label: 'Africa/Nairobi' }, { value: 'UTC', label: 'UTC' }]}
        onChange={value => change('timeZone', value)} /></Row>
      <Row icon={CalendarDays} label={t.date}><Select label={t.date} value={preferences.dateFormat}
        options={['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'].map(value => ({ value, label: value }))}
        onChange={value => change('dateFormat', value)} /></Row>
      <Row icon={Clock3} label={t.time}><Select label={t.time} value={preferences.timeFormat}
        options={[{ value: '12h', label: '12-hour' }, { value: '24h', label: '24-hour' }]}
        onChange={value => change('timeFormat', value)} /></Row>
    </Section>

    <Section title={t.workspace}>
      <Row icon={Globe2} label={t.landing}><Select label={t.landing} value={preferences.defaultLanding}
        options={[{ value: 'home', label: t.home }, { value: 'space', label: t.space, disabled: !spaceAvailable }, { value: 'last', label: t.last }]}
        onChange={value => change('defaultLanding', value)} /></Row>
      <Row icon={Grid2X2} label={t.layout}><Segmented label={t.layout} value={preferences.layout}
        options={[{ value: 'grid', label: t.grid, icon: Grid2X2 }, { value: 'list', label: t.list, icon: LayoutList }]}
        onChange={value => change('layout', value)} /></Row>
    </Section>

    <Section title={t.notifications}>
      <Row icon={Mail} label={t.email} description={t.emailUnavailable}>
        <Switch label={t.email} checked={preferences.emailNotifications} disabled onChange={value => change('emailNotifications', value)} />
      </Row>
      <Row icon={Volume2} label={t.sounds} description={t.soundsUnavailable}>
        <Switch label={t.sounds} checked={preferences.notificationSounds} disabled onChange={value => change('notificationSounds', value)} />
      </Row>
    </Section>

    <Section title={t.accessibility}>
      <Row icon={Contrast} label={t.contrast}><Switch label={t.contrast} checked={preferences.highContrast}
        onChange={value => change('highContrast', value)} /></Row>
    </Section>

    <button type="button" onClick={() => setConfirmReset(true)}
      className="flex min-h-12 w-full items-center gap-3 rounded-control border border-(--workspace-line) px-4 text-left text-sm font-medium text-heading hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent">
      <RotateCcw className="size-5" strokeWidth={1.6} aria-hidden="true" />
      <span className="flex-1">{t.reset}</span>
      <ChevronRight className="size-4 text-body" aria-hidden="true" />
    </button>
    <ResetDialog open={confirmReset} onClose={() => setConfirmReset(false)}
      onConfirm={() => { resetPreferences(); setConfirmReset(false) }} t={t} />
  </div>
}
