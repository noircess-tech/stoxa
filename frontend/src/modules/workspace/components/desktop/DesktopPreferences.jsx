import { Languages, Layers3, Moon, PanelLeft, Sparkles } from 'lucide-react'
import { usePersonalisation } from '../../features/personalisation/usePersonalisation.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'

export default function DesktopPreferences() {
  const { preferences, setPreference, saveError } = usePersonalisation()
  const t = useWorkspaceText()
  const switches = [
    { label: 'darkMode', Icon: Moon, checked: preferences.theme === 'dark', change: value => setPreference('theme', value ? 'dark' : 'light') },
    { label: 'raisedGlass', Icon: Layers3, checked: preferences.raisedGlass, change: value => setPreference('raisedGlass', value) },
    { label: 'animations', Icon: Sparkles, checked: !preferences.reduceMotion, change: value => setPreference('reduceMotion', !value) },
    { label: 'expandedSidebar', Icon: PanelLeft, checked: preferences.desktopSidebarExpanded, change: value => setPreference('desktopSidebarExpanded', value) },
  ]

  return <div className="desktop-preferences">
    <section aria-label={t('appearance')}>
      <h3>{t('appearance')}</h3>
      {switches.map(({ label, Icon, checked, change }) => <div className="desktop-preference-row" key={label}>
        <Icon size={19} strokeWidth={1.6} aria-hidden="true" />
        <span>{t(label)}</span>
        <button type="button" className="desktop-switch" role="switch" aria-label={t(label)} aria-checked={checked}
          onClick={() => change(!checked)}><span aria-hidden="true" /></button>
      </div>)}
    </section>
    <section aria-label={t('language')}>
      <h3>{t('language')}</h3>
      <label className="desktop-preference-row">
        <Languages size={19} strokeWidth={1.6} aria-hidden="true" />
        <span>{t('displayLanguage')}</span>
        <select className="desktop-field" value={preferences.language}
          onChange={event => setPreference('language', event.target.value)}>
          <option value="en">English</option>
          <option value="sw">Kiswahili</option>
        </select>
      </label>
    </section>
    {saveError && <p role="alert" className="text-sm">{saveError}</p>}
  </div>
}
