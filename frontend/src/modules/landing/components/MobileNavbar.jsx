import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getStartedLink, publicNavigationLinks, signInLink } from '../data/navigation.js'

export default function MobileNavbar() {
  const [isOpen, setIsOpen] = useState(false)
  const menuId = useId()
  const menuToggle = useRef(null)
  const reduceMotion = useReducedMotion()

  function closeMenu() {
    setIsOpen(false)
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' && isOpen) {
      event.stopPropagation()
      closeMenu()
      menuToggle.current?.focus()
    }
  }

  function handleBlur(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      closeMenu()
    }
  }

  return (
    <div className="md:hidden" onKeyDown={handleKeyDown} onBlur={handleBlur}>
      <button
        type="button"
        ref={menuToggle}
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        className="public-action public-action-secondary size-12 cursor-pointer p-0"
        onClick={() => setIsOpen(open => !open)}
      >
        <svg aria-hidden="true" className="size-5" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d={isOpen ? 'm6 6 12 12M18 6 6 18' : 'M4 6h16M4 12h16M4 18h16'} />
        </svg>
      </button>

      <LazyMotion features={domAnimation}>
        <m.nav
          id={menuId}
          aria-label="Mobile navigation"
          aria-hidden={!isOpen}
          inert={!isOpen}
          initial={false}
          animate={{ height: isOpen ? 'auto' : 0, opacity: isOpen ? 1 : 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
          className="absolute inset-x-0 top-full overflow-hidden"
        >
          <div className="public-glass mt-2 grid max-h-[calc(100dvh-6rem)] gap-2 overflow-y-auto rounded-card bg-canvas/90 p-3">
            <ul className="grid gap-1">
              {publicNavigationLinks.map(({ label, to }) => (
                <li key={to}>
                  <Link className="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold
                    text-body hover:bg-raised/70" to={to} onClick={closeMenu}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-2 border-t border-accent/30 pt-3">
              <Link className="public-action public-action-secondary px-2" to={signInLink.to} onClick={closeMenu}>
                {signInLink.label}
              </Link>
              <Link className="public-action public-action-primary px-2" to={getStartedLink.to} onClick={closeMenu}>
                {getStartedLink.label}
              </Link>
            </div>
          </div>
        </m.nav>
      </LazyMotion>
    </div>
  )
}
