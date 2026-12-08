import { useEffect, useId, useRef } from 'react'
import { LogOut, X } from 'lucide-react'
import Button from '../../../../components/ui/Button.jsx'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import { useLogout } from '../../../sessions/hooks/useLogout.js'

export default function AccountSignOutDialog({ open, onClose, desktop = false }) {
  const dialogRef = useRef(null)
  const headingId = useId()
  const t = useWorkspaceText()
  const { logout, submitting, error } = useLogout()

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  function close() {
    if (!submitting) onClose()
  }

  return (
    <dialog ref={dialogRef} aria-labelledby={headingId} onCancel={event => { event.preventDefault(); close() }}
      className={'workspace-dialog fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md rounded-panel border p-6 text-body backdrop:bg-black/70 sm:p-7' + (desktop ? ' desktop-signout-dialog' : '')}>
      <button type="button" aria-label="Close sign out dialog" onClick={close} disabled={submitting}
        className="absolute right-5 top-5 grid size-10 cursor-pointer place-items-center rounded-control text-body hover:bg-surface hover:text-heading focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-50">
        <X size={20} strokeWidth={1.6} aria-hidden="true" />
      </button>
      {!desktop && <span className="grid size-12 place-items-center rounded-xl border border-red-500/20 bg-red-500/10 text-red-500">
        <LogOut size={21} strokeWidth={1.6} aria-hidden="true" />
      </span>}
      <h2 id={headingId} className="mt-5 pr-8 text-xl font-semibold tracking-tight text-heading">{desktop ? t('signOutTitle') : 'Sign out of STOXA?'}</h2>
      <p className="mt-2 text-sm leading-relaxed">{desktop ? t('signOutDescription') : 'You will need to sign in again to access your workspace.'}</p>
      {error && <p role="alert" className="mt-5 text-sm text-red-500">{error}</p>}
      <div className="mt-7 flex flex-wrap justify-end gap-3">
        <Button variant="outline" onClick={close} disabled={submitting}>{desktop ? t('cancel') : 'Cancel'}</Button>
        <button type="button" onClick={logout} disabled={submitting}
          className="public-action cursor-pointer border-red-600 bg-red-600 text-white hover:border-red-500 hover:bg-red-500 disabled:cursor-default disabled:opacity-60">
          {desktop ? t(submitting ? 'signingOut' : 'signOut') : submitting ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </dialog>
  )
}
