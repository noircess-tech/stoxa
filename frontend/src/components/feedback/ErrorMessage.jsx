import Alert from '../ui/Alert.jsx'

export default function ErrorMessage({ children, ...props }) {
  return children ? <Alert {...props} tone="error">{children}</Alert> : null
}
