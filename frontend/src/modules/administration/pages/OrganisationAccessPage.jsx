import { Link } from 'react-router-dom'
import { Building2 } from 'lucide-react'
import PageHeader from '../../workspace/components/PageHeader.jsx'
import { adminPath } from '../config/adminNavigation.js'

// Organisation context selection is reserved for the Tenant and Organisation
// modules. No production organisation data is requested in Sprint 02.
export default function OrganisationAccessPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Organisation access" description="Access to customer organisations is granted for specific administrative work." />
      <section className="workspace-frame max-w-2xl rounded-panel p-6 sm:p-9" aria-labelledby="organisation-access-status">
        <span className="workspace-tile grid size-14 place-items-center rounded-2xl text-heading" aria-hidden="true">
          <Building2 size={27} strokeWidth={1.5} />
        </span>
        <h2 id="organisation-access-status" className="mt-6 text-xl font-semibold tracking-tight text-heading">
          Organisation access is being prepared
        </h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-body">
          Authorised organisation contexts will appear here when tenant management is released. Access will always be checked by STOXA before any customer information is shown.
        </p>
        <Link to={adminPath()}
          className="workspace-button-secondary mt-6 inline-flex min-h-11 items-center justify-center rounded-control border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-accent">
          Return to Home
        </Link>
      </section>
    </div>
  )
}
