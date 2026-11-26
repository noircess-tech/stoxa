import EmptyState from './EmptyState.jsx'

export default function ErrorState({ className = '', ...props }) {
  return <EmptyState {...props} className={`border-s-4 border-s-accent ${className}`} />
}
