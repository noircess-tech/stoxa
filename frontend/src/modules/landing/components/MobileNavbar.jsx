import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { getStartedLink, publicNavigationLinks } from '../data/navigation.js'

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
        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[#d8c9e6]
          bg-white/75 px-4 text-sm font-semibold text-[#481474] hover:bg-white"
        onClick={() => setIsOpen(open => !open)}
      >
        {isOpen ? 'Close menu' : 'Menu'}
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
          <div className="mt-2 grid gap-2 rounded-2xl border border-[#e5d8ef] bg-[#fbfaff]/95
            p-3 shadow-[0_12px_32px_-22px_#4e21796b] backdrop-blur-lg">
            <ul className="grid gap-1">
              {publicNavigationLinks.map(({ label, to }) => (
                <li key={to}>
                  <Link className="flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold
                    text-[#481474] hover:bg-[#eee9ff]" to={to} onClick={closeMenu}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
            <Link className="public-action public-action-primary" to={getStartedLink.to} onClick={closeMenu}>
              {getStartedLink.label}
            </Link>
          </div>
        </m.nav>
      </LazyMotion>
    </div>
  )
}
