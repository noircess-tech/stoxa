import { useEffect, useId, useRef } from 'react'
import Button from './Button.jsx'

export default function Modal({ open, onClose, title, children, initialFocusRef, className = '', presentation = 'dialog' }) {
  const titleId = useId()
  const dialog = useRef(null)
  const previousFocus = useRef(null)

  useEffect(() => {
    const element = dialog.current
    if (open && !element.open) {
      previousFocus.current = document.activeElement
      element.showModal()
      initialFocusRef?.current?.focus()
    }
    if (!open && element.open) {
      element.close()
      if (previousFocus.current?.isConnected) previousFocus.current.focus({ preventScroll: true })
    }
  }, [initialFocusRef, open])

  return (
    <dialog ref={dialog} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose() }}
      onClose={event => { if (open && !event.currentTarget.open) onClose() }}
      data-presentation={presentation}
      className={'public-glass fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-card p-5 text-body backdrop:bg-canvas/80 sm:p-6 ' + className + (presentation === 'adaptive' || presentation === 'sheet' ? ' stoxa-adaptive-dialog' : '')}>
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-xl font-bold text-heading">{title}</h2>
        <Button variant="text" className="shrink-0" aria-label="Close dialog" onClick={onClose}>Close</Button>
      </div>
      <div className="mt-4">{children}</div>
    </dialog>
  )
}
