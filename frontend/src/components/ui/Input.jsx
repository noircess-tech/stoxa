export default function Input({ label, error, type = 'text', className = '', id, ...props }) {
  const inputId = id || props.name
  const input = (
    <input {...props} id={inputId} type={type}
      className={`stoxa-input ${error ? 'border-red-400' : ''} ${className}`.trim()} />
  )
  if (!label && !error) return input
  return (
    <label className="block">
      {label && <span className="mb-1.5 block text-sm font-medium text-heading">{label}</span>}
      {input}
      {error && <span className="mt-1.5 block text-sm text-red-400">{error}</span>}
    </label>
  )
}
