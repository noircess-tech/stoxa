export default function RadioGroup({ legend, name, options, value, onChange, disabled = false, required = false, describedBy }) {
  return (
    <fieldset disabled={disabled} aria-describedby={describedBy} className="grid min-w-0 gap-2">
      <legend className="mb-2 text-sm font-bold text-heading">{legend}</legend>
      {options.map(option => (
        <label key={option.value} className="public-inset flex min-h-11 items-center gap-3 rounded-control px-3 py-2">
          <input type="radio" name={name} value={option.value} checked={value === option.value}
            onChange={() => onChange(option.value)} disabled={option.disabled} required={required} />
          {option.label}
        </label>
      ))}
    </fieldset>
  )
}
