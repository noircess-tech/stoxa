import { m, useReducedMotion } from 'framer-motion'
import { NavLink } from 'react-router-dom'
import { dockSpring } from '../../animations/dock.motion.js'
import WorkspaceIcon from '../WorkspaceIcon.jsx'
import DockTooltip from './DockTooltip.jsx'

export default function DockItem({ destination, to }) {
  const reducedMotion = useReducedMotion()
  return (
    <NavLink to={to} end={!destination.path}
      className="group relative isolate flex min-h-13 min-w-0 flex-col items-center justify-center gap-1 rounded-control px-0.5 text-body transition-colors hover:text-stoxa-indigo sm:px-2">
      {({ isActive }) => (
        <>
          {isActive && <m.span layoutId={reducedMotion ? undefined : 'workspace-dock-active'}
            transition={reducedMotion ? { duration: 0 } : dockSpring}
            className="workspace-dock-active absolute inset-0 -z-10 rounded-control" aria-hidden="true" />}
          <m.span whileHover={reducedMotion ? undefined : { y: -2 }} transition={dockSpring}>
            <WorkspaceIcon name={destination.icon} className="size-5 sm:size-[1.35rem]" />
          </m.span>
          <span className={'text-[.62rem] leading-none whitespace-nowrap sm:text-xs ' + (isActive ? 'font-bold text-stoxa-indigo' : 'font-medium')}>
            {destination.label}
          </span>
          <DockTooltip label={destination.label} />
        </>
      )}
    </NavLink>
  )
}
