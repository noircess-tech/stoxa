import { Link } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import { legalPaths } from '../../../constants/routePaths.js'
import { getStartedLink } from '../data/navigation.js'

const footerLinks = [
  { label: 'Terms', to: legalPaths.terms },
  { label: 'Privacy', to: legalPaths.privacy },
  { label: getStartedLink.label, to: getStartedLink.to, cta: true },
]

export default function Footer() {
  return (
    <footer className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-3
      border-t border-accent/15 py-6 sm:flex-row sm:items-center">
      <p className="text-sm text-body">© {new Date().getFullYear()} NOIRCESS</p>

      <nav aria-label="Footer navigation">
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {footerLinks.map(({ label, to, cta }) => (
            <li key={to}>
              {cta ? (
                <Button to={to}>{label}</Button>
              ) : (
                <Link
                  className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-body transition-colors hover:text-heading hover:underline hover:underline-offset-4"
                  to={to}
                >
                  {label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  )
}
