import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'

export default function RegistrationForm({ fields, initialValues = {}, terms, backTo, submitLabel, validate, onSubmit }) {
  const [values, setValues] = useState(initialValues)
  const [submitErrors, setSubmitErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const pending = useRef(false)
  const fieldErrors = validate?.(values) ?? {}

  function errorFor(name) {
    return ((submitted || touched[name]) && fieldErrors[name]) || submitErrors[name]
  }

  function change(name, value) {
    setValues(previous => ({ ...previous, [name]: value }))
    if (validate) setTouched(previous => ({ ...previous, [name]: true }))
    setSubmitErrors(previous => ({ ...previous, [name]: undefined, form: undefined }))
  }

  async function submit(event) {
    event.preventDefault()
    if (pending.current) return

    const form = event.currentTarget
    setSubmitted(true)
    const firstInvalidField = Object.keys(fieldErrors)[0]
    if (firstInvalidField) {
      setSubmitErrors({})
      form.elements.namedItem(firstInvalidField)?.focus()
      return
    }

    pending.current = true
    setSubmitting(true)
    setSubmitErrors({})
    try {
      const nextErrors = await onSubmit(values)
      setSubmitErrors(nextErrors)
      const firstField = Object.keys(nextErrors).find(name => name !== 'form')
      if (firstField) form.elements.namedItem(firstField)?.focus()
    } finally {
      pending.current = false
      setSubmitting(false)
    }
  }

  return (
    <form className="registration-form" onSubmit={submit} noValidate aria-busy={submitting}>
      <div className="registration-fields">
        {fields.map(field => {
          const id = 'field-' + field.name
          const Input = field.inputComponent ?? 'input'
          const error = errorFor(field.name)
          return (
            <div className="registration-field" key={field.name}>
              <label htmlFor={id}>
                {field.label}
                {field.optional && <span className="field-option">Optional</span>}
              </label>
              <Input
                {...field.inputProps}
                id={id}
                name={field.name}
                type={field.type ?? 'text'}
                value={values[field.name] ?? ''}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                maxLength={field.maxLength}
                readOnly={submitting}
                required={!field.optional}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? id + '-error' : undefined}
                onChange={event => change(field.name, event.target.value)}
              />
              {error && <p className="field-error" id={id + '-error'} role="alert">{error}</p>}
            </div>
          )
        })}
      </div>
      {terms && (
        <div className="terms-field">
          <div className="terms-control">
            <input type="checkbox" name="termsAccepted" checked={Boolean(values.termsAccepted)}
              required disabled={submitting} aria-invalid={Boolean(errorFor('termsAccepted'))}
              aria-labelledby="terms-label"
              aria-describedby={errorFor('termsAccepted') ? 'terms-error' : undefined}
              onChange={event => change('termsAccepted', event.target.checked)} />
            <span id="terms-label">{terms}</span>
          </div>
          {errorFor('termsAccepted') && <p className="field-error" id="terms-error" role="alert">{errorFor('termsAccepted')}</p>}
        </div>
      )}
      {submitErrors.form && <p className="field-error" role="alert">{submitErrors.form}</p>}
      <div className="registration-actions">
        <Link className="secondary-action" to={backTo}>Back</Link>
        <button className="primary-action" type="submit" disabled={submitting}>
          {submitting ? 'Submitting…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
