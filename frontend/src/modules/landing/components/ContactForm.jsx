import { useRef } from 'react'
import { Link } from 'react-router-dom'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import SuccessMessage from '../../../components/feedback/SuccessMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import { legalPaths } from '../../../constants/routePaths.js'
import { usePublicSubmission } from '../hooks/usePublicSubmission.js'

const labelClass = 'grid min-w-0 gap-1.5 text-sm font-semibold text-heading'
const fieldClass = 'w-full min-h-11 rounded-control border border-accent/65 bg-surface px-3 py-2.5 text-sm font-normal text-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

export default function ContactForm() {
  const { submit, submitting, status } = usePublicSubmission('contact')
  const lastAttempt = useRef(null)

  async function sendMessage(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const name = fields.get('name').trim()
    const email = fields.get('email').trim()
    const subject = fields.get('subject').trim()
    const message = fields.get('message').trim()

    if (!message) {
      const messageField = form.elements.namedItem('message')
      messageField.setCustomValidity('Enter a message.')
      messageField.reportValidity()
      return
    }

    const values = { name, email, subject, message }
    const payload = JSON.stringify(values)
    if (lastAttempt.current?.payload !== payload) {
      lastAttempt.current = { payload, id: crypto.randomUUID() }
    }

    const received = await submit(form, { ...values, submissionId: lastAttempt.current.id })
    if (received) lastAttempt.current = null
  }

  return (
    <section id="message" tabIndex={-1} aria-labelledby="contact-form-title" className="public-inset min-w-0 scroll-mt-8 rounded-card p-4 outline-none sm:p-6">
      <h2 id="contact-form-title" className="text-xl font-bold text-heading">Send us a message</h2>
      <form aria-labelledby="contact-form-title" className="mt-5" onSubmit={sendMessage}>
        <fieldset className="grid min-w-0 gap-4" disabled={submitting}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Full name
              <input className={fieldClass} name="name" autoComplete="name" required pattern={'.*\\S.*'} maxLength={120} />
            </label>
            <label className={labelClass}>
              Email address
              <input className={fieldClass} name="email" type="email" autoComplete="email" required maxLength={254} />
            </label>
          </div>
          <label className={labelClass}>
            Subject
            <input className={fieldClass} name="subject" required pattern={'.*\\S.*'} maxLength={120} />
          </label>
          <label className={labelClass}>
            Message
            <textarea className={`${fieldClass} resize-y`} name="message" rows={6} required maxLength={1500}
              onInput={event => event.currentTarget.setCustomValidity('')} />
          </label>
          <p className="text-sm leading-relaxed text-body/90">
            We use these details to respond to your enquiry.{' '}
            <Link className="underline underline-offset-2" to={legalPaths.privacy} target="_blank" rel="noreferrer">Privacy Policy</Link>
          </p>
          <Button className="justify-self-start disabled:cursor-wait" type="submit" disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit'}
          </Button>
        </fieldset>
        {status?.received && <SuccessMessage className="mt-3">Thank you. STOXA received your message.</SuccessMessage>}
        <ErrorMessage className="mt-3">{status?.error}</ErrorMessage>
      </form>
    </section>
  )
}
