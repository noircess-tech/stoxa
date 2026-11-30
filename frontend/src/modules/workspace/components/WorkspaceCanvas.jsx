import { useEffect, useRef } from 'react'
import { m, useReducedMotion } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import { workspaceEntrance } from '../animations/workspace.motion.js'

export default function WorkspaceCanvas() {
  const { pathname } = useLocation()
  const reducedMotion = useReducedMotion()
  const main = useRef(null)
  const previousPath = useRef(pathname)

  useEffect(() => {
    if (previousPath.current === pathname) return
    const nextFrame = requestAnimationFrame(() => {
      previousPath.current = pathname
      window.scrollTo({ top: 0, behavior: 'instant' })
      main.current?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(nextFrame)
  }, [pathname])

  return (
    <main ref={main} id="workspace-content" tabIndex={-1}
      className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] outline-none sm:px-8 sm:pt-10">
      <m.div key={pathname} {...workspaceEntrance(reducedMotion)}><Outlet /></m.div>
    </main>
  )
}
