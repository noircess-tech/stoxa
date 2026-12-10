import { useLayoutEffect, useRef } from 'react'
import { m, useReducedMotion } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import { workspaceEntrance } from '../animations/workspace.motion.js'
import { usePersonalisation } from '../features/personalisation/usePersonalisation.js'

export default function WorkspaceCanvas() {
  const { pathname } = useLocation()
  const reducedMotion = useReducedMotion()
  const { preferences } = usePersonalisation()
  const main = useRef(null)
  const previousPath = useRef(pathname)

  useLayoutEffect(() => {
    if (previousPath.current === pathname) return
    previousPath.current = pathname
    window.scrollTo({ top: 0, behavior: 'instant' })
    // Complete route focus before painting, not in a delayed frame that can
    // steal focus from a link or form the user has already interacted with.
    const active = document.activeElement
    if (!main.current?.contains(active) || active === document.body) {
      main.current?.focus({ preventScroll: true })
    }
  }, [pathname])

  return (
    <main ref={main} id="workspace-content" tabIndex={-1}
      className="workspace-main mx-auto w-full max-w-[1440px] scroll-mt-24 px-4 pt-8 pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none sm:px-8 sm:pt-10 lg:px-12 xl:px-16">
      <m.div key={pathname} {...workspaceEntrance(reducedMotion || preferences.reduceMotion)}><Outlet /></m.div>
    </main>
  )
}
