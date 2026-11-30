import { ModuleGlyph } from '../../../landing/components/ModuleIcon.jsx'
import WorkspaceIcon from '../WorkspaceIcon.jsx'

const sizes = {
  small: 'size-10 rounded-xl [&_svg]:size-5',
  regular: 'size-12 rounded-[.9rem] [&_svg]:size-6',
  large: 'size-16 rounded-[1.15rem] [&_svg]:size-8',
}

export default function ApplicationIcon({ app, size = 'regular' }) {
  return (
    <span className={'workspace-tile grid shrink-0 place-items-center ' + sizes[size] + ' ' +
      (app.type === 'business' ? 'text-stoxa-indigo' : 'text-accent')} aria-hidden="true">
      {app.type === 'business' ? <ModuleGlyph icon={app.icon} /> : <WorkspaceIcon name={app.icon} />}
    </span>
  )
}
