const tones = {
  neutral: 'border-accent/35 bg-panel text-body',
  accent: 'border-accent bg-accent text-on-accent',
}

export default function Badge({ children, tone = 'neutral', className = '' }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${tones[tone]} ${className}`}>
      {children}
    </span>
  )
}
