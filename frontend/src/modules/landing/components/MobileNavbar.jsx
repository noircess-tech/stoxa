import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import { getStartedLink, publicNavigationLinks, signInLink } from '../data/navigation.js'

export default function MobileNavbar() {
  const [isOpen, setIsOpen] = useState(false)
  const menuId = useId()
  const menuToggle = useRef(null)
  const reduceMotion = useReducedMotion()
  const MenuIcon = isOpen ? X : Menu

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
    <div className="lg:hidden" onKeyDown={handleKeyDown} onBlur={handleBlur}>
      <Button
        variant="secondary"
        ref={menuToggle}
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={isOpen ? 'Close menu' : 'Open menu'}
        className="size-12 p-0!"
        onClick={() => setIsOpen(open => !open)}
      >
        <MenuIcon aria-hidden="true" size={20} strokeWidth={1.7} />
      </Button>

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
          <div className="stoxa-nav-glass mt-2 grid max-h-[calc(100dvh-6rem)] gap-2 overflow-y-auto p-3">
            <ul className="grid gap-1">
              {publicNavigationLinks.map(({ label, to }) => (
                <li key={to}>
                  <NavLink end className="flex min-h-11 items-center rounded-lg px-3 text-sm font-medium
                    text-body hover:bg-raised hover:text-heading aria-[current=page]:bg-accent/10 aria-[current=page]:text-accent"
                    to={to} onClick={closeMenu}>
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-2 border-t border-accent/15 pt-3">
              <Button variant="secondary" className="px-2!" to={signInLink.to} onClick={closeMenu}>{signInLink.label}</Button>
              <Button className="px-2!" to={getStartedLink.to} onClick={closeMenu}>{getStartedLink.label}</Button>
            </div>
          </div>
        </m.nav>
      </LazyMotion>
    </div>
  )
}
