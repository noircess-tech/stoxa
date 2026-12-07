import { useEffect, useRef } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'

export default function AdminAuthLayout() {
  const { pathname } = useLocation()
  const main = useRef(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    main.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <div className="stoxa-original-theme public-background min-h-dvh px-4 py-5 sm:px-7 sm:py-8">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between gap-4">
          <Link to="/" className="public-logo-plate focus-visible:outline-2 focus-visible:outline-accent" aria-label="STOXA home">
            <img src={import.meta.env.BASE_URL + 'logo.svg'} alt="STOXA" className="h-7 w-auto max-w-36" />
          </Link>
          <span className="rounded-full border border-accent/25 bg-panel/50 px-3 py-1.5 text-xs font-semibold tracking-[0.12em] text-body uppercase">
            Admin Portal
          </span>
        </header>
        <LazyMotion features={domAnimation}>
          <m.main ref={main} id="admin-auth-content"
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
            className="mx-auto mt-[clamp(3rem,9vw,6.5rem)] max-w-2xl rounded-panel border border-accent/20 bg-surface/75 p-5 shadow-2xl shadow-black/15 backdrop-blur-lg sm:p-9">
            <Outlet />
          </m.main>
        </LazyMotion>
        <footer className="mx-auto mt-8 max-w-2xl text-center text-xs text-body">© {new Date().getFullYear()} Noircess</footer>
      </div>
    </div>
  )
}
