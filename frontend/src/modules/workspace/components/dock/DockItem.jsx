import { m, useReducedMotion } from 'framer-motion'
import { BriefcaseBusiness, House, Layers3, UserRound } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { dockSpring } from '../../animations/dock.motion.js'
import { usePersonalisation } from '../../features/personalisation/usePersonalisation.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import DockTooltip from './DockTooltip.jsx'

const dockIcons = { home: House, space: Layers3, work: BriefcaseBusiness, account: UserRound }

export default function DockItem({ destination, to }) {
  const reducedMotion = useReducedMotion()
  const { preferences } = usePersonalisation()
  const t = useWorkspaceText()
  const motionOff = reducedMotion || preferences.reduceMotion
  const flat = !preferences.raisedGlass
  const Icon = dockIcons[destination.id]
  const label = ['home', 'space', 'work', 'account'].includes(destination.id) ? t(destination.id) : destination.label
  return (
    <NavLink to={to} end={!destination.path}
      className="group relative isolate flex min-h-13 min-w-0 flex-col items-center justify-center gap-1 rounded-control px-0.5 text-body
        motion-safe:transition-colors hover:text-heading focus-visible:outline-2 focus-visible:outline-accent sm:min-h-14 sm:px-2">
      {({ isActive }) => (
        <>
          {isActive && <m.span layoutId={motionOff || flat ? undefined : 'workspace-dock-active'}
            transition={motionOff || flat ? { duration: 0 } : dockSpring}
            className="workspace-dock-active absolute inset-0 -z-10 rounded-control" aria-hidden="true" />}
          <m.span className={isActive ? 'text-on-accent' : ''} whileHover={motionOff || flat ? undefined : { y: -1 }} transition={dockSpring}>
            <Icon className="size-5 sm:size-[1.35rem]" strokeWidth={1.6} aria-hidden="true" />
          </m.span>
          <span className={'text-xs leading-none whitespace-nowrap ' + (isActive ? 'font-semibold text-on-accent' : 'font-medium')}>
            {label}
          </span>
          <DockTooltip label={label} />
        </>
      )}
    </NavLink>
  )
}
