export default function FormError({ children, className = '', ...props }) {
  if (!children) return null
  return <p {...props} role="alert" className={`field-error ${className}`}>{children}</p>
}
