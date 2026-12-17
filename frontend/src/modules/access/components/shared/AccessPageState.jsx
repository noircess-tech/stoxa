import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Spinner from '../../../../components/ui/Spinner.jsx'
import Button from '../../../../components/ui/Button.jsx'

export default function AccessPageState({ loading, loadingLabel = 'Loading', error, onRetry, empty, emptyTitle = 'Nothing here yet', emptyDescription = 'Items will appear here when they are available.' }) {
  if (loading) return <Spinner label={loadingLabel} />
  if (error) return <div className="space-y-3"><ErrorMessage>{error}</ErrorMessage>{onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}</div>
  if (empty) return <div className="workspace-frame rounded-panel p-5"><h2 className="text-base font-semibold text-heading">{emptyTitle}</h2><p className="mt-2 text-sm text-body">{emptyDescription}</p></div>
  return null
}
