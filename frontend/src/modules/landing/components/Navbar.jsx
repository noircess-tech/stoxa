import { Link } from 'react-router-dom'
import { getStartedLink, publicNavigationLinks } from '../data/navigation.js'
import MobileNavbar from './MobileNavbar.jsx'

export default function Navbar() {
  return (
    <header className="relative z-10 mx-auto w-full max-w-6xl pt-3 sm:pt-4">
      <div className="relative flex min-h-16 items-center justify-between gap-4 rounded-2xl border
        border-white/90 bg-white/65 px-4 shadow-[0_12px_32px_-25px_#4e21796b] backdrop-blur-lg sm:px-6">
        <Link className="inline-flex shrink-0 rounded-md" to="/" aria-label="STOXA home">
          <img className="h-auto w-[clamp(7.25rem,17vw,9.375rem)]"
            src={import.meta.env.BASE_URL + 'logo.svg'} alt="" width={150} height={43} />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-5 md:flex">
          <ul className="flex flex-wrap items-center gap-1">
            {publicNavigationLinks.map(({ label, to }) => (
              <li key={to}>
                <Link className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold
                  text-[#481474] hover:bg-white/75" to={to}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
          <Link className="public-action public-action-primary" to={getStartedLink.to}>
            {getStartedLink.label}
          </Link>
        </nav>

        <MobileNavbar />
      </div>
    </header>
  )
}
