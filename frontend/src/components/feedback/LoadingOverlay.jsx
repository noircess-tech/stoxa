import Spinner from '../ui/Spinner.jsx'

export default function LoadingOverlay({ label = 'Loading…' }) {
  return (
    <div role="status" className="absolute inset-0 z-10 grid place-items-center rounded-[inherit] bg-canvas/90">
      <div className="public-raised flex items-center gap-3 rounded-control px-4 py-3 text-sm font-bold text-heading">
        <Spinner label={null} />
        <span>{label}</span>
      </div>
    </div>
  )
}
