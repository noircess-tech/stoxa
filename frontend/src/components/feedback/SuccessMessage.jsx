import Alert from '../ui/Alert.jsx'

export default function SuccessMessage({ children, ...props }) {
  return children ? <Alert {...props} tone="success">{children}</Alert> : null
}
