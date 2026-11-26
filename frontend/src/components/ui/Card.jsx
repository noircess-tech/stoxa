const surfaces = {
  glass: 'public-glass',
  raised: 'public-raised',
  inset: 'public-inset',
}

export default function Card({ children, as: Element = 'div', surface = 'glass', className = '', ...props }) {
  return <Element {...props} className={`${surfaces[surface]} rounded-card p-4 sm:p-6 ${className}`}>{children}</Element>
}
