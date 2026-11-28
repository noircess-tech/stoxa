import { m } from 'framer-motion'

export default function AuthSuccessMessage({ title, children, reduceMotion, motion }) {
  return (
    <div className="public-inset flex items-center gap-4 rounded-card p-4 sm:p-5" role="status">
      <m.span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent"
        initial={reduceMotion ? false : { scale: 0.85 }} animate={{ scale: 1 }} transition={motion} aria-hidden="true">
        <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 4 4L19 6" /></svg>
      </m.span>
      <div>
        <h2 className="font-bold text-heading">{title}</h2>
        <p className="mt-1 text-sm text-body">{children}</p>
      </div>
    </div>
  )
}
