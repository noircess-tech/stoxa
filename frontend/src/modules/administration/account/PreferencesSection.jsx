import { SlidersHorizontal } from 'lucide-react'
import Button from '../../../components/ui/Button.jsx'
import { layouts, iconSizes, themes } from '../../workspace/config/workspace.config.js'
import PreferenceSelector from '../../workspace/features/personalisation/PreferenceSelector.jsx'
import { usePersonalisation } from '../../workspace/features/personalisation/usePersonalisation.js'

export default function PreferencesSection() {
  const { preferences, setPreference, resetAppearance } = usePersonalisation()
  return (
    <section className="workspace-frame rounded-panel p-5 sm:p-7" aria-labelledby="admin-preferences-title">
      <div className="flex items-center gap-3">
        <div className="workspace-tile grid size-10 place-items-center rounded-xl text-heading"><SlidersHorizontal className="size-5" aria-hidden="true" /></div>
        <div>
          <h2 id="admin-preferences-title" className="workspace-section-title">Preferences</h2>
          <p className="mt-1 text-sm">Personalise this Admin Portal on this device.</p>
        </div>
      </div>
      <div className="mt-6 space-y-6">
        <PreferenceSelector name="theme" title="Colour theme" options={themes} />
        <PreferenceSelector name="layout" title="Application layout" options={layouts} />
        <PreferenceSelector name="iconSize" title="Application icon size" options={iconSizes} />
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-heading">
          <input type="checkbox" checked={preferences.reduceMotion}
            onChange={event => setPreference('reduceMotion', event.target.checked)} />
          Reduce motion
        </label>
        <Button variant="text" onClick={resetAppearance}>Reset appearance</Button>
      </div>
    </section>
  )
}
