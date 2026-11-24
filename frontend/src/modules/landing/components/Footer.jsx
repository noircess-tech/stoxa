import { Link } from 'react-router-dom'
import { publicNavigationLinks } from '../data/navigation.js'

export default function Footer() {
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3
      border-t border-accent/30 py-5 sm:flex-row sm:items-center">
      <p className="text-sm text-body">© {new Date().getFullYear()} NOIRCESS</p>

      <nav aria-label="Footer navigation">
        <ul className="flex flex-wrap items-center gap-x-5">
          {publicNavigationLinks.map(({ label, to }) => (
            <li key={to}>
              <Link className="inline-flex min-h-11 items-center rounded-sm text-sm font-semibold
                text-body hover:underline hover:underline-offset-4" to={to}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  )
}
