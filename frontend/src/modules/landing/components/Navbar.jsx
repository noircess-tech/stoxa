import { Link, NavLink } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import { getStartedLink, publicNavigationLinks, signInLink } from '../data/navigation.js'
import MobileNavbar from './MobileNavbar.jsx'

export default function Navbar() {
  return (
    <header className="stoxa-original-theme relative z-10 mx-auto w-full max-w-6xl pt-2 sm:pt-3">
      <div className="stoxa-nav-glass relative flex min-h-16 items-center justify-between gap-3 px-3 sm:px-4 lg:gap-4 lg:px-6">
        <Link className="inline-flex shrink-0 items-center rounded-lg py-1" to="/" aria-label="STOXA home">
          <img className="h-auto w-[clamp(7.25rem,17vw,9rem)]"
            src={import.meta.env.BASE_URL + 'images/branding/stoxa-horizontal-dark.svg'} alt="" width={150} height={43} />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-5 whitespace-nowrap lg:flex">
          <ul className="flex items-center lg:gap-1">
            {publicNavigationLinks.map(({ label, to }) => (
              <li key={to}>
                <NavLink end className="inline-flex min-h-11 items-center rounded-lg px-2.5 text-sm font-medium
                  text-body transition-colors hover:text-heading aria-[current=page]:text-accent lg:px-3" to={to}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2 lg:gap-3">
            <Button variant="ghost" className="px-2.5! text-heading lg:px-3!" to={signInLink.to}>{signInLink.label}</Button>
            <Button className="px-4! lg:px-5!" to={getStartedLink.to}>{getStartedLink.label}</Button>
          </div>
        </nav>

        <MobileNavbar />
      </div>
    </header>
  )
}
