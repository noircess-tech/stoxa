import Alert from '../../../components/ui/Alert.jsx'

export default function PaymentErrorMessage({ children, className = '' }) {
  return children ? <Alert tone="error" className={className}>{children}</Alert> : null
}
