import { useId } from 'react'
import FormError from './FormError.jsx'

export default function FormField({ label, children, id, error, optional, hint }) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const hintId = inputId + '-hint'
  const errorId = inputId + '-error'
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="registration-field">
      <label htmlFor={inputId}>
        {label}
        {optional && <span className="field-option">Optional</span>}
      </label>
      {children({ id: inputId, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy })}
      {hint && <p id={hintId} className="text-xs text-body">{hint}</p>}
      <FormError id={errorId}>{error}</FormError>
    </div>
  )
}
