export default function FormSection({ title, description, children, className = '', ...props }) {
  return (
    <fieldset {...props} className={`grid min-w-0 gap-4 ${className}`}>
      <legend className="mb-2 text-base font-bold text-heading">{title}</legend>
      {description && <p className="text-sm text-body">{description}</p>}
      {children}
    </fieldset>
  )
}
