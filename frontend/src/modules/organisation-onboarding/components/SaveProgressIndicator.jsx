import Spinner from '../../../components/ui/Spinner.jsx'

export default function SaveProgressIndicator({ saving }) {
  return saving ? (
    <p className="mt-4 flex items-center gap-2 text-sm text-body" role="status">
      <Spinner label={null} /> Saving your registration. Keep this page open.
    </p>
  ) : null
}
