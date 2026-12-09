import PageHeader from '../../../components/PageHeader.jsx'
import { useWorkspace } from '../../../hooks/useWorkspace.js'

export default function AppsHeader() {
  const { workspace } = useWorkspace()
  const sandbox = workspace?.accessMode === 'ADMIN_PREVIEW'
  return <PageHeader icon="apps" title="Apps"
    description={sandbox
      ? 'Explore your system applications and the business modules enabled in the internal STOXA Sandbox.'
      : 'Explore your system applications and the business modules included in your STOXA plan.'} />
}
