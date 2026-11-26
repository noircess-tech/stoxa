const tones = {
  info: 'public-inset text-body',
  error: 'border border-accent bg-surface text-heading',
  success: 'public-raised text-heading',
}

export default function Alert({ children, tone = 'info', className = '', ...props }) {
  return (
    <div {...props} role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-control px-4 py-3 text-sm leading-relaxed ${tones[tone]} ${className}`}>
      {children}
    </div>
  )
}
