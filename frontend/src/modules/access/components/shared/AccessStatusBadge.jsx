import { statusLabel } from '../../utils/accessConstants.js'
export default function AccessStatusBadge({ status }) {
  return <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-body">{statusLabel(status)}</span>
}
