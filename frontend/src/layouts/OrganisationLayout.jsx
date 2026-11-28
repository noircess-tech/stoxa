import { Link, NavLink, Outlet } from 'react-router-dom'
import { publicPaths } from '../constants/routePaths.js'

export function WorkspaceLayout({ title, navigation = [], actions, light = false }) {
  const surface = light ? 'organisation-workspace bg-canvas text-body' : 'public-background'
  return (
    <div className={`${surface} min-h-dvh px-[clamp(0.875rem,4vw,3rem)]`}>
      <header className="mx-auto flex min-h-20 w-full max-w-6xl flex-wrap items-center justify-between gap-3 border-b border-accent/30 py-4">
        <div className="flex flex-wrap items-center gap-4">
          <Link to={publicPaths.home} className="public-logo-plate" aria-label="STOXA home">
            <img src={import.meta.env.BASE_URL + 'logo.svg'} alt="" width={150} height={43} className="h-auto w-32" />
          </Link>
          <p className="font-semibold text-heading">{title}</p>
        </div>
        {actions}
      </header>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 py-5 md:flex-row md:gap-7">
        {navigation.length > 0 && (
          <nav aria-label={title} className="public-glass self-start rounded-card p-2 md:w-52 md:shrink-0">
            <ul className="flex flex-wrap gap-1 md:flex-col">
              {navigation.map(({ to, label, end }) => (
                <li key={to}>
                  <NavLink to={to} end={end}
                    className="flex min-h-11 items-center rounded-control px-3 text-sm font-semibold hover:bg-raised aria-[current=page]:bg-accent aria-[current=page]:text-on-accent">
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <main className="min-w-0 flex-1" id="workspace-content"><Outlet /></main>
      </div>
    </div>
  )
}

export default function OrganisationLayout({ title = 'Organisation workspace', ...props }) {
  return <WorkspaceLayout {...props} title={title} light />
}
