import { Link } from 'react-router-dom'
import { useWorkspaceBranding } from '../../hooks/useWorkspaceBranding.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'

export default function BrandIdentity() {
  const { name, logo, organisationName, custom } = useWorkspaceBranding()
  const workspacePath = useWorkspaceNavigation()
  return (
    <Link to={workspacePath()} className="flex min-h-11 min-w-0 items-center gap-2 rounded-control sm:gap-3"
      aria-label={name + ' workspace home for ' + organisationName}>
      <span className="grid h-9 w-21 shrink-0 place-items-center overflow-hidden rounded-lg bg-white px-1.5 sm:w-25">
        <img key={logo} src={logo} width={120} height={35} alt={name}
          className="h-full w-full object-contain"
          referrerPolicy="no-referrer"
          onError={custom ? event => {
            const fallback = import.meta.env.BASE_URL + 'logo.svg'
            if (event.currentTarget.getAttribute('src') !== fallback) event.currentTarget.src = fallback
          } : undefined} />
      </span>
      <span className="hidden h-5 w-px shrink-0 bg-accent/20 sm:block" aria-hidden="true" />
      <span className="hidden min-w-0 truncate text-sm font-semibold text-heading sm:block">{organisationName}</span>
    </Link>
  )
}
