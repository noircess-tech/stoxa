import EmptyState from './EmptyState.jsx'

export default function SuccessState({ title, ...props }) {
  return (
    <EmptyState {...props} title={
      <span className="inline-flex items-center gap-2"><span aria-hidden="true" className="text-accent">✓</span>{title}</span>
    } />
  )
}
