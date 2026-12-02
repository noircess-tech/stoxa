import Button from '../../../../components/ui/Button.jsx'
import { iconSizes, layouts, themes } from '../../config/workspace.config.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import PreferenceSelector from './PreferenceSelector.jsx'
import { usePersonalisation } from './usePersonalisation.js'

export default function PersonalisationPanel() {
  const { preferences, setPreference, resetAppearance } = usePersonalisation()
  const { demo } = useWorkspace()
  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed">{demo ? 'Changes apply for this demo session.' :
        'Changes apply immediately and are saved for this workspace in this browser.'}</p>
      <PreferenceSelector name="layout" title="Application layout" options={layouts} />
      <PreferenceSelector name="iconSize" title="Icon size" options={iconSizes} />
      <PreferenceSelector name="theme" title="Colour theme" options={themes} />
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-medium text-heading">
        <input type="checkbox" checked={preferences.reduceMotion} onChange={event => setPreference('reduceMotion', event.target.checked)}
          className="size-4 accent-accent" />
        Reduce motion
      </label>
      <Button variant="text" onClick={resetAppearance}>Reset appearance</Button>
    </div>
  )
}
