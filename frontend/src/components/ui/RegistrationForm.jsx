import { useState } from 'react'
import { Link } from 'react-router-dom'

export default function RegistrationForm({ fields, initialValues = {}, terms, backTo, submitLabel, onSubmit }) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})

  function change(name, value) {
    setValues(previous => ({ ...previous, [name]: value }))
    setErrors(previous => ({ ...previous, [name]: undefined, form: undefined }))
  }

  function submit(event) {
    event.preventDefault()
    const nextErrors = onSubmit(values)
    setErrors(nextErrors)
    const firstField = Object.keys(nextErrors).find(name => name !== 'form')
    if (firstField) event.currentTarget.elements.namedItem(firstField)?.focus()
  }

  return (
    <form className="registration-form" onSubmit={submit} noValidate>
      <div className="registration-fields">
        {fields.map(field => {
          const id = 'field-' + field.name
          return (
            <div className="registration-field" key={field.name}>
              <label htmlFor={id}>
                {field.label}
                {field.optional && <span className="field-option">Optional</span>}
              </label>
              <input
                id={id}
                name={field.name}
                type={field.type ?? 'text'}
                value={values[field.name] ?? ''}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                maxLength={field.maxLength}
                required={!field.optional}
                aria-invalid={Boolean(errors[field.name])}
                aria-describedby={errors[field.name] ? id + '-error' : undefined}
                onChange={event => change(field.name, event.target.value)}
              />
              {errors[field.name] && <p className="field-error" id={id + '-error'} role="alert">{errors[field.name]}</p>}
            </div>
          )
        })}
      </div>
      {terms && (
        <div className="terms-field">
          <label>
            <input type="checkbox" name="termsAccepted" checked={Boolean(values.termsAccepted)}
              aria-describedby={errors.termsAccepted ? 'terms-error' : undefined}
              onChange={event => change('termsAccepted', event.target.checked)} />
            <span>Confirm terms acceptance for this preview</span>
          </label>
          {errors.termsAccepted && <p className="field-error" id="terms-error" role="alert">{errors.termsAccepted}</p>}
        </div>
      )}
      {errors.form && <p className="field-error" role="alert">{errors.form}</p>}
      <div className="registration-actions">
        <Link className="secondary-action" to={backTo}>Back</Link>
        <button className="primary-action" type="submit">{submitLabel}</button>
      </div>
    </form>
  )
}
