import { useId, useRef, useState } from 'react'
import FormError from '../forms/FormError.jsx'
import FormField from '../forms/FormField.jsx'
import StepNavigation from '../navigation/StepNavigation.jsx'
import Button from './Button.jsx'
import Checkbox from './Checkbox.jsx'
import Input from './Input.jsx'

export default function RegistrationForm({ fields, initialValues = {}, terms, backTo, submitLabel,
  pendingLabel = 'Submitting…', validate, onSubmit }) {
  const [values, setValues] = useState(initialValues)
  const [submitErrors, setSubmitErrors] = useState({})
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const pending = useRef(false)
  const termsId = useId()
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
          const Control = field.inputComponent ?? Input
          return (
            <FormField key={field.name} label={field.label} optional={field.optional} error={errorFor(field.name)}>
              {controlProps => (
                <Control
                  {...field.inputProps}
                  {...controlProps}
                  name={field.name}
                  type={field.type ?? 'text'}
                  value={values[field.name] ?? ''}
                  placeholder={field.placeholder}
                  autoComplete={field.autoComplete}
                  maxLength={field.maxLength}
                  readOnly={submitting}
                  required={!field.optional}
                  onChange={event => change(field.name, event.target.value)}
                />
              )}
            </FormField>
          )
        })}
      </div>
      {terms && (
        <div className="terms-field">
          <div className="terms-control">
            <Checkbox name="termsAccepted" checked={Boolean(values.termsAccepted)}
              required disabled={submitting} aria-invalid={Boolean(errorFor('termsAccepted'))}
              aria-labelledby={termsId}
              aria-describedby={errorFor('termsAccepted') ? termsId + '-error' : undefined}
              onChange={event => change('termsAccepted', event.target.checked)} />
            <span id={termsId}>{terms}</span>
          </div>
          <FormError id={termsId + '-error'}>{errorFor('termsAccepted')}</FormError>
        </div>
      )}
      <FormError>{submitErrors.form}</FormError>
      <StepNavigation backTo={backTo}>
        <Button type="submit" disabled={submitting}>
          {submitting ? pendingLabel : submitLabel}
        </Button>
      </StepNavigation>
    </form>
  )
}
