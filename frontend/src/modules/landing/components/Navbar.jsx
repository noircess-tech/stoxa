import { Link } from 'react-router-dom'
import { getStartedLink, publicNavigationLinks, signInLink } from '../data/navigation.js'
import MobileNavbar from './MobileNavbar.jsx'

export default function Navbar() {
  return (
    <header className="relative z-10 mx-auto w-full max-w-6xl pt-3 sm:pt-4">
      <div className="public-glass relative flex min-h-16 items-center justify-between gap-3 rounded-card px-3 sm:px-4 lg:gap-4 lg:px-6">
        <Link className="public-logo-plate" to="/" aria-label="STOXA home">
          <img className="h-auto w-[clamp(7.25rem,17vw,9.375rem)]"
            src={import.meta.env.BASE_URL + 'logo.svg'} alt="" width={150} height={43} />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-2 whitespace-nowrap md:flex lg:gap-4">
          <ul className="flex items-center lg:gap-1">
            {publicNavigationLinks.map(({ label, to }) => (
              <li key={to}>
                <Link className="inline-flex min-h-11 items-center rounded-xl px-2 text-sm font-semibold
                  text-body hover:bg-raised/70 lg:px-3" to={to}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex items-center gap-2 lg:gap-3">
            <Link className="inline-flex min-h-11 items-center rounded-xl px-2 text-sm font-semibold
              text-heading hover:bg-raised/70 lg:px-3" to={signInLink.to}>
              {signInLink.label}
            </Link>
            <Link className="public-action public-action-primary px-3 lg:px-5" to={getStartedLink.to}>
              {getStartedLink.label}
            </Link>
          </div>
        </nav>

        <MobileNavbar />
      </div>
    </header>
  )
}
