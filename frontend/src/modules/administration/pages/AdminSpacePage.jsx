import { Link } from 'react-router-dom'
import { Layers3 } from 'lucide-react'
import PageHeader from '../../workspace/components/PageHeader.jsx'
import { adminPath } from '../config/adminNavigation.js'

export default function AdminSpacePage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Space" description="A place for shared administrative work when platform collaboration becomes available." />
      <section className="workspace-frame max-w-2xl rounded-panel p-6 sm:p-9" aria-labelledby="admin-space-status">
        <span className="workspace-tile grid size-14 place-items-center rounded-2xl text-heading" aria-hidden="true">
          <Layers3 size={27} strokeWidth={1.5} />
        </span>
        <h2 id="admin-space-status" className="mt-6 text-xl font-semibold tracking-tight text-heading">Space is planned</h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-body">
          Collaboration tools are being prepared. Your administrator account and platform home are available now.
        </p>
        <Link to={adminPath()}
          className="workspace-button-secondary mt-6 inline-flex min-h-11 items-center justify-center rounded-control border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-accent">
          Return to Home
        </Link>
      </section>
    </div>
  )
}
