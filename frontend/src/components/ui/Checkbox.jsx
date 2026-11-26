export default function Checkbox({ className = '', ...props }) {
  return <input {...props} type="checkbox" className={`shrink-0 ${className}`} />
}
