import { AnimatePresence, m } from 'framer-motion'

export default function AuthErrorMessage({ id, children, motion, appear }) {
  return (
    <AnimatePresence initial={false}>
      {children && <m.p id={id} role="alert" className="field-error mt-2" initial={appear}
        animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={motion}>{children}</m.p>}
    </AnimatePresence>
  )
}
