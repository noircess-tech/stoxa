import AdaptiveDialog from '../../../../components/adaptive/AdaptiveDialog.jsx'
import Button from '../../../../components/ui/Button.jsx'

export default function AccessConfirmDialog({ open, title, description, confirmLabel='Confirm', onConfirm, onClose, busy=false }) {
  return (
    <AdaptiveDialog open={open} onClose={onClose} title={title}>
      {description && <p className="text-sm text-body">{description}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={onConfirm} disabled={busy}>{busy ? 'Working...' : confirmLabel}</Button>
        <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
      </div>
    </AdaptiveDialog>
  )
}
