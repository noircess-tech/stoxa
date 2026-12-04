import PageHeader from '../../components/PageHeader.jsx'
import { useWorkspace } from '../../hooks/useWorkspace.js'

export default function OrganisationPage() {
  const { workspace: { organisation }, demo } = useWorkspace()
  const details = [
    ...(!demo ? [['Organisation ID', organisation.publicId ?? organisation.id], ['Tenant ID', organisation.tenantId]] : []),
    ['Organisation type', organisation.type], ['Industry', organisation.industry],
    ['Country', organisation.countryCode], ['Business email', organisation.businessEmail], ['Business phone', organisation.businessPhone],
  ].filter(([, value]) => typeof value === 'string' && value.trim())

  return (
    <div className="space-y-7">
      <PageHeader icon="organisation" title="Organisation" description={demo ? 'Details for the selected sample organisation.' :
        'The business details recorded when you registered with STOXA.'} />
      <section className="workspace-frame max-w-2xl rounded-panel p-5 sm:p-7">
        <h2 className="text-xl font-semibold text-heading">{organisation.name}</h2>
        <dl className="mt-4 divide-y divide-accent/15">
          {details.map(([label, value]) => <div key={label} className="grid gap-1 py-3 text-sm sm:grid-cols-[11rem_1fr]">
            <dt>{label}</dt><dd className="wrap-anywhere font-semibold text-heading">{value}</dd>
          </div>)}
        </dl>
      </section>
    </div>
  )
}
