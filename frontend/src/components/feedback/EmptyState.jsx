import Card from '../ui/Card.jsx'

export default function EmptyState({ title, description, children, headingAs: Heading = 'h2', headingId, className = '' }) {
  return (
    <Card className={className}>
      <Heading id={headingId} tabIndex={-1} className="text-balance text-2xl font-bold text-heading">{title}</Heading>
      {description && <p className="mt-3 leading-relaxed text-body">{description}</p>}
      {children && <div className="mt-6 flex flex-wrap gap-3">{children}</div>}
    </Card>
  )
}
