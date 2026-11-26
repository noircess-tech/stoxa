export default function Input({ type = 'text', className = '', ...props }) {
  return (
    <input {...props} type={type}
      className={`stoxa-input ${className}`} />
  )
}
