import { m } from 'framer-motion'
import { useRef } from 'react'
import { otpLength, readOtpDigits } from '../validation/otpSchema.js'

export default function OTPInput({ digits, onChange, readOnly, invalid, describedBy, reduceMotion }) {
  const inputs = useRef([])

  function focusDigit(index) {
    const input = inputs.current[Math.min(Math.max(index, 0), otpLength - 1)]
    input?.focus()
    input?.select()
  }

  function writeDigits(index, value) {
    if (readOnly) return
    const incoming = readOtpDigits(value)
    if (!incoming) return

    const start = incoming.length === otpLength ? 0 : index
    const next = [...digits]
    for (const [offset, digit] of [...incoming].slice(0, otpLength - start).entries()) {
      next[start + offset] = digit
    }
    onChange(next)
    focusDigit(start + incoming.length)
  }

  function clearDigit(index) {
    const next = [...digits]
    next[index] = ''
    onChange(next)
  }

  function handleKeyDown(event, index) {
    const { key } = event
    if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'Home' || key === 'End') {
      event.preventDefault()
      if (key === 'Home') focusDigit(0)
      else if (key === 'End') focusDigit(otpLength - 1)
      else focusDigit(index + (key === 'ArrowLeft' ? -1 : 1))
    }

    if (key === 'Backspace' && !readOnly) {
      event.preventDefault()
      const previous = digits[index] ? index : Math.max(index - 1, 0)
      clearDigit(previous)
      focusDigit(previous)
    }
  }

  return (
    <fieldset aria-describedby={describedBy} className="min-w-0">
      <legend className="text-sm font-bold text-heading">Verification code</legend>
      <div className="mt-3 grid max-w-[27rem] grid-cols-6 gap-1.5 sm:gap-2.5">
        {digits.map((digit, index) => (
          <m.div key={index} initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.24, delay: reduceMotion ? 0 : index * 0.035, ease: 'easeOut' }}>
            <input
              ref={element => { inputs.current[index] = element }}
              name={`otp-${index + 1}`}
              aria-label={`Digit ${index + 1} of ${otpLength}`}
              inputMode="numeric"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              maxLength={otpLength}
              value={digit}
              readOnly={readOnly}
              aria-invalid={invalid}
              aria-describedby={invalid ? describedBy : undefined}
              className="public-inset h-11 w-full min-w-0 rounded-control text-center text-lg font-bold tabular-nums text-heading
                focus:border-accent focus:bg-panel focus:outline-2 focus:outline-offset-2 focus:outline-accent
                aria-invalid:border-accent sm:h-15 sm:text-2xl"
              onFocus={event => event.currentTarget.select()}
              onClick={event => event.currentTarget.select()}
              onKeyDown={event => handleKeyDown(event, index)}
              onPaste={event => {
                event.preventDefault()
                writeDigits(index, event.clipboardData.getData('text'))
              }}
              onChange={event => {
                if (event.target.value) writeDigits(index, event.target.value)
                else if (!readOnly) clearDigit(index)
              }} />
          </m.div>
        ))}
      </div>
    </fieldset>
  )
}
