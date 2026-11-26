import { domAnimation, LazyMotion, m, useReducedMotion } from 'framer-motion'

export default function FadeIn({ children, className = '', offset = 0 }) {
  const reducedMotion = useReducedMotion()

  return (
    <LazyMotion features={domAnimation}>
      <m.div className={className} initial={reducedMotion ? false : { opacity: 0, y: offset }}
        animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.2, ease: 'easeOut' }}>
        {children}
      </m.div>
    </LazyMotion>
  )
}
