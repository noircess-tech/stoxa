import Button from '../../../../components/ui/Button.jsx'
import { backgrounds, iconSizes, layouts } from '../../config/workspace.config.js'
import PreferenceSelector from './PreferenceSelector.jsx'
import { usePersonalisation } from './usePersonalisation.js'

export default function PersonalisationPanel() {
  const { preferences, setPreference, resetAppearance } = usePersonalisation()
  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed">Changes apply immediately and are saved for this workspace in this browser.</p>
      <PreferenceSelector name="layout" title="Application layout" options={layouts} />
      <PreferenceSelector name="iconSize" title="Icon size" options={iconSizes} />
      <PreferenceSelector name="background" title="Background" options={backgrounds} />
      <label className="flex cursor-pointer items-start gap-3 border-t border-accent/15 pt-4">
        <input type="checkbox" className="mt-0.5 size-5 accent-accent" checked={preferences.ambient}
          onChange={event => setPreference('ambient', event.target.checked)} />
        <span>
          <span className="block text-sm font-semibold text-heading">Ambient Workspace</span>
          <span className="mt-1 block text-sm">Add a soft wash of colour to the canvas.</span>
        </span>
      </label>
      <Button variant="text" onClick={resetAppearance}>Reset appearance</Button>
    </div>
  )
}
