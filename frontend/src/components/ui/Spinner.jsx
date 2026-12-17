export default function Spinner({ label = 'Loading…', className = '' }) {
  return (
    <span role={label ? 'status' : undefined} aria-hidden={label ? undefined : true}
      className={`inline-flex items-center gap-2 ${className}`}>
      <span aria-hidden="true"
        className="size-5 shrink-0 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" />
      {label && <span className="sr-only">{label}</span>}
    </span>
  )
}
