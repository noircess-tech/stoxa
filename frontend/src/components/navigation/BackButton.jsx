import Button from '../ui/Button.jsx'

export default function BackButton({ children = 'Back', ...props }) {
  return <Button {...props} variant="secondary">{children}</Button>
}
