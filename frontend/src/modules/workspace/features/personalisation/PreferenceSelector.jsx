import { usePersonalisation } from './usePersonalisation.js'

export default function PreferenceSelector({ name, title, options }) {
  const { preferences, setPreference } = usePersonalisation()
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-heading">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ value, label }) => (
          <label key={value} className="relative grid min-h-11 cursor-pointer place-items-center">
            <input className="peer sr-only" type="radio" name={'workspace-' + name} value={value}
              checked={preferences[name] === value} onChange={() => setPreference(name, value)} />
            <span className="rounded-control border border-accent/20 bg-canvas/80 px-3 py-2 text-sm peer-checked:border-accent peer-checked:bg-panel peer-checked:font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
