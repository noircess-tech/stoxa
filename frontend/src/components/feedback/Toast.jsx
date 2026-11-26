import Alert from '../ui/Alert.jsx'
import Button from '../ui/Button.jsx'

export default function Toast({ children, tone, onDismiss }) {
  if (!children) return null

  return (
    <div className="public-raised fixed right-3 bottom-3 z-30 flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-control p-2 shadow-lg sm:right-5 sm:bottom-5">
      <Alert tone={tone}>{children}</Alert>
      {onDismiss && <Button variant="text" onClick={onDismiss}>Dismiss</Button>}
    </div>
  )
}
