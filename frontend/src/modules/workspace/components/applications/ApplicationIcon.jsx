import { ModuleGlyph } from '../../../landing/components/ModuleIcon.jsx'
import WorkspaceIcon from '../WorkspaceIcon.jsx'

const sizes = {
  small: 'size-10 rounded-xl [&_svg]:size-5',
  regular: 'size-12 rounded-[.9rem] [&_svg]:size-6',
  launcher: 'desktop-app-icon',
  pinned: 'size-14 rounded-[.875rem] [&_svg]:size-7',
  large: 'size-16 rounded-[1.15rem] [&_svg]:size-8',
}

export default function ApplicationIcon({ app, size = 'regular' }) {
  return (
    <span className={'workspace-tile grid shrink-0 place-items-center text-heading ' + sizes[size]} aria-hidden="true">
      {app.type === 'business' && !app.workspaceIcon ? <ModuleGlyph icon={app.icon} /> : <WorkspaceIcon name={app.icon} />}
    </span>
  )
}
