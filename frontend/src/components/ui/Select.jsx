export default function Select({ children, className = '', ...props }) {
  return (
    <select {...props} className={`stoxa-input ${className}`}>
      {children}
    </select>
  )
}
