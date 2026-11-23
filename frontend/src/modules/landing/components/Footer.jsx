import { Link } from 'react-router-dom'
import { getStartedLink, publicNavigationLinks } from '../data/navigation.js'

export default function Footer() {
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3
      border-t border-[#e5d8ef] py-5 sm:flex-row sm:items-center">
      <Link className="inline-flex rounded-md" to="/" aria-label="STOXA home">
        <img className="h-auto w-[7.25rem]" src={import.meta.env.BASE_URL + 'logo.svg'}
          alt="" width={116} height={33} />
      </Link>

      <nav aria-label="Footer navigation">
        <ul className="flex flex-wrap items-center gap-x-5">
          {[...publicNavigationLinks, getStartedLink].map(({ label, to }) => (
            <li key={to}>
              <Link className="inline-flex min-h-11 items-center rounded-sm text-sm font-semibold
                text-[#481474] hover:underline hover:underline-offset-4" to={to}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  )
}
