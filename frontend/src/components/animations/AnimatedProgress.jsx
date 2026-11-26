import { domAnimation, LazyMotion, m, useReducedMotion } from 'framer-motion'

export default function AnimatedProgress({ label, value, max = 100, valueText }) {
  const reducedMotion = useReducedMotion()
  const current = Math.min(max, Math.max(0, value))

  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max}
      aria-valuenow={current} aria-valuetext={valueText} className="public-inset h-2 overflow-hidden rounded-full">
      <LazyMotion features={domAnimation}>
        <m.div aria-hidden="true" initial={false} animate={{ width: (max > 0 ? current / max * 100 : 0) + '%' }}
          transition={{ duration: reducedMotion ? 0 : 0.25 }} className="h-full rounded-full bg-accent" />
      </LazyMotion>
    </div>
  )
}
