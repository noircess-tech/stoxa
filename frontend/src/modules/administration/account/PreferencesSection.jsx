import { useEffect, useState } from 'react'
import { CalendarDays, Check, Clock3, Globe2, Monitor, Moon, RotateCcw, SlidersHorizontal, Sun } from 'lucide-react'
import { useAdminAuth } from '../../admin-authentication/context/AdminAuthContext.jsx'
import { usePersonalisation } from '../../workspace/features/personalisation/usePersonalisation.js'

const defaultRegional = {
  language: 'en', timeZoneMode: 'auto', timeZone: 'UTC',
  dateFormat: 'DD/MM/YYYY', timeFormat: '24-hour',
}
const dateFormats = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD']
const timeFormats = ['12-hour', '24-hour']
const appearances = [
  { value: 'light', label: 'Light', description: 'Bright and clear', icon: Sun },
  { value: 'dark', label: 'Dark', description: 'Quiet and focused', icon: Moon },
  { value: 'system', label: 'System', description: 'Match your device', icon: Monitor },
]

function detectedTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

function timeZones() {
  let supported = []
  try { supported = Intl.supportedValuesOf?.('timeZone') ?? [] } catch { /* Older browsers use the fallback. */ }
  return [...new Set(['UTC', detectedTimeZone(), ...supported])].sort((a, b) => a.localeCompare(b))
}
const availableTimeZones = timeZones()

function regionalStorageKey(adminId) {
  return `stoxa:admin:regional:${adminId}`
}

function readRegionalPreferences(adminId) {
  const defaults = { ...defaultRegional, timeZone: detectedTimeZone() }
  if (!adminId) return defaults
  try {
    const saved = JSON.parse(localStorage.getItem(regionalStorageKey(adminId)))
    if (!saved || typeof saved !== 'object') return defaults
    return {
      language: 'en',
      timeZoneMode: saved.timeZoneMode === 'manual' ? 'manual' : 'auto',
      timeZone: availableTimeZones.includes(saved.timeZone) ? saved.timeZone : defaults.timeZone,
      dateFormat: dateFormats.includes(saved.dateFormat) ? saved.dateFormat : defaults.dateFormat,
      timeFormat: timeFormats.includes(saved.timeFormat) ? saved.timeFormat : defaults.timeFormat,
    }
  } catch {
    return defaults
  }
}

function ThemeMiniature({ mode }) {
  const panels = mode === 'system' ? ['light', 'dark'] : [mode]
  return <span aria-hidden="true" className="flex h-23 overflow-hidden rounded-xl border border-black/10">
    {panels.map(panel => <span key={panel} className={`flex min-w-0 flex-1 flex-col gap-2 p-3 ${panel === 'light' ? 'bg-[#f7f8fa]' : 'bg-black'}`}>
      <span className={`h-1.5 w-1/2 rounded-full ${panel === 'light' ? 'bg-[#cbd0d7]' : 'bg-[#5d6066]'}`} />
      <span className="flex gap-1.5">
        <span className={`h-9 flex-1 rounded-lg border ${panel === 'light' ? 'border-black/8 bg-white' : 'border-white/12 bg-white/8'}`} />
        <span className={`h-9 flex-1 rounded-lg border ${panel === 'light' ? 'border-black/8 bg-white' : 'border-white/12 bg-white/8'}`} />
      </span>
      <span className={`h-1.5 w-2/3 rounded-full ${panel === 'light' ? 'bg-[#dce0e5]' : 'bg-[#3e4148]'}`} />
    </span>)}
  </span>
}

function PreferenceSelect({ id, label, icon: Icon, value, onChange, children, disabled = false }) {
  return <label htmlFor={id} className="grid gap-2 text-sm font-medium text-heading">
    <span className="flex items-center gap-2"><Icon className="size-4" strokeWidth={1.7} aria-hidden="true" />{label}</span>
    <select id={id} value={value} onChange={onChange} disabled={disabled}
      className="min-h-11 w-full rounded-xl border border-(--workspace-line) bg-canvas px-3 text-sm text-heading outline-none transition-colors focus-visible:border-(--color-heading) focus-visible:ring-2 focus-visible:ring-(--workspace-line) disabled:cursor-not-allowed disabled:opacity-60">
      {children}
    </select>
  </label>
}

function PreferencesContent({ adminId }) {
  const { preferences, setPreference, resetAppearance } = usePersonalisation()
  const [regional, setRegional] = useState(() => readRegionalPreferences(adminId))

  useEffect(() => {
    if (!adminId) return
    try { localStorage.setItem(regionalStorageKey(adminId), JSON.stringify(regional)) }
    catch { /* The choices still work for this visit when browser storage is blocked. */ }
  }, [adminId, regional])

  function updateRegional(name, value) {
    setRegional(current => ({ ...current, [name]: value }))
  }

  function resetDefaults() {
    resetAppearance()
    setRegional({ ...defaultRegional, timeZone: detectedTimeZone() })
  }

  return <section className="workspace-frame rounded-panel p-5 sm:p-7" aria-labelledby="admin-preferences-title">
    <div className="flex items-start gap-3">
      <div className="workspace-tile grid size-10 shrink-0 place-items-center rounded-xl text-heading"><SlidersHorizontal className="size-5" strokeWidth={1.7} aria-hidden="true" /></div>
      <div>
        <h2 id="admin-preferences-title" className="workspace-section-title">Preferences</h2>
        <p className="mt-1 text-sm">Choose how your Admin workspace looks and feels.</p>
      </div>
    </div>

    <div className="mt-7 space-y-8">
      <fieldset>
        <legend className="text-base font-semibold text-heading">Appearance</legend>
        <p className="mt-1 text-sm">Your choice updates the workspace immediately.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {appearances.map(({ value, label, description, icon: Icon }) => {
            const selected = preferences.theme === value
            return <button key={value} type="button" aria-pressed={selected} onClick={() => setPreference('theme', value)}
              className={`min-h-44 rounded-2xl border p-3 text-left transition-[border-color,background-color,transform] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-heading) motion-safe:hover:-translate-y-0.5 ${selected ? 'border-(--color-heading) bg-(--color-surface)' : 'border-(--workspace-line) bg-transparent hover:bg-(--workspace-hover)'}`}>
              <ThemeMiniature mode={value} />
              <span className="mt-3 flex items-start justify-between gap-2">
                <span className="flex items-center gap-2 font-medium text-heading"><Icon className="size-4" strokeWidth={1.7} aria-hidden="true" />{label}</span>
                <span className={`grid size-5 place-items-center rounded-full border ${selected ? 'border-(--color-heading) bg-(--color-heading) text-(--color-on-accent)' : 'border-(--workspace-line)'}`} aria-hidden="true">
                  {selected && <Check className="size-3" strokeWidth={2} />}
                </span>
              </span>
              <span className="mt-1 block text-xs">{description}</span>
            </button>
          })}
        </div>
      </fieldset>

      <div className="border-t border-(--workspace-divider) pt-6">
        <h3 className="text-base font-semibold text-heading">Interface animations</h3>
        <label className="mt-4 flex min-h-11 cursor-pointer items-center justify-between gap-4 rounded-xl border border-(--workspace-line) px-4 py-3">
          <span><span className="block text-sm font-medium text-heading">Enable animations</span>
            <span className="mt-1 block text-xs">Your device’s reduced-motion setting is still respected.</span></span>
          <input type="checkbox" role="switch" checked={!preferences.reduceMotion}
            onChange={event => setPreference('reduceMotion', !event.target.checked)}
            className="size-5 shrink-0 accent-(--color-accent)" />
        </label>
      </div>

      <div className="border-t border-(--workspace-divider) pt-6">
        <h3 className="text-base font-semibold text-heading">Regional preferences</h3>
        <p className="mt-1 text-sm">English is the currently supported interface language.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <PreferenceSelect id="admin-language" label="Language" icon={Globe2} value={regional.language} disabled onChange={() => {}}>
            <option value="en">English</option>
          </PreferenceSelect>
          <PreferenceSelect id="admin-timezone-mode" label="Timezone" icon={Clock3} value={regional.timeZoneMode}
            onChange={event => updateRegional('timeZoneMode', event.target.value)}>
            <option value="auto">Automatic ({detectedTimeZone()})</option>
            <option value="manual">Choose manually</option>
          </PreferenceSelect>
          {regional.timeZoneMode === 'manual' && <PreferenceSelect id="admin-timezone" label="Selected timezone" icon={Globe2}
            value={regional.timeZone} onChange={event => updateRegional('timeZone', event.target.value)}>
            {availableTimeZones.map(zone => <option key={zone} value={zone}>{zone.replaceAll('_', ' ')}</option>)}
          </PreferenceSelect>}
          <PreferenceSelect id="admin-date-format" label="Date format" icon={CalendarDays} value={regional.dateFormat}
            onChange={event => updateRegional('dateFormat', event.target.value)}>
            {dateFormats.map(format => <option key={format} value={format}>{format}</option>)}
          </PreferenceSelect>
          <PreferenceSelect id="admin-time-format" label="Time format" icon={Clock3} value={regional.timeFormat}
            onChange={event => updateRegional('timeFormat', event.target.value)}>
            {timeFormats.map(format => <option key={format} value={format}>{format}</option>)}
          </PreferenceSelect>
        </div>
        <p role="status" className="mt-4 text-xs leading-relaxed">
          These regional choices are saved in this browser when storage is available. Account-wide preference syncing is not available yet, and other Admin pages do not use these formats yet.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--workspace-divider) pt-6">
        <p className="max-w-xl text-xs leading-relaxed">Appearance and animation settings are stored on this device. They are not synced to your administrator account.</p>
        <button type="button" onClick={resetDefaults}
          className="workspace-button-secondary inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-heading)">
          <RotateCcw className="size-4" strokeWidth={1.7} aria-hidden="true" />Reset to default
        </button>
      </div>
    </div>
  </section>
}

export default function PreferencesSection() {
  const { state } = useAdminAuth()
  return <PreferencesContent key={state.adminId ?? 'anonymous'} adminId={state.adminId} />
}
