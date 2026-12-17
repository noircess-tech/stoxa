import { useRef, useState } from 'react'
import FormError from '../forms/FormError.jsx'
import FormField from '../forms/FormField.jsx'
import StepNavigation from '../navigation/StepNavigation.jsx'
import Button from './Button.jsx'
import Input from './Input.jsx'

export default function RegistrationForm({ fields, initialValues = {}, terms: Terms, renderFields, backTo, submitLabel, submitClassName,
  pendingLabel = 'Submitting…', validate, onSubmit }) {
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

  function renderField(field) {
    const Control = field.inputComponent ?? Input
    return (
      <FormField key={field.name} label={field.label} optional={field.optional} hint={field.hint} error={errorFor(field.name)}>
        {controlProps => (
          <Control {...field.inputProps} {...controlProps} name={field.name} type={field.type}
            value={values[field.name] ?? ''} placeholder={field.placeholder} autoComplete={field.autoComplete}
            maxLength={field.maxLength} readOnly={submitting || field.readOnly} required={!field.optional && !field.readOnly}
            onChange={event => change(field.name, event.target.value)} />
        )}
      </FormField>
    )
  }

  return (
    <form className="registration-form" onSubmit={submit} noValidate aria-busy={submitting}>
      {renderFields ? renderFields(renderField) : <div className="registration-fields">{fields.map(renderField)}</div>}
      {Terms && <Terms checked={Boolean(values.termsAccepted)} pending={submitting} error={errorFor('termsAccepted')}
        onChange={checked => change('termsAccepted', checked)} />}
      <FormError>{submitErrors.form}</FormError>
      <StepNavigation backTo={backTo}>
        <Button type="submit" disabled={submitting} className={submitClassName}>
          {submitting ? pendingLabel : submitLabel}
        </Button>
      </StepNavigation>
    </form>
  )
}
