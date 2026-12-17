import { m } from 'framer-motion'
import { useId } from 'react'
import { otpLength, readOtpDigits } from '../validation/otpSchema.js'

const slots = Array.from({ length: otpLength }, (_, index) => index)
const filled = { opacity: 1, scale: 1 }
const checking = { opacity: [1, 0.45, 1], scale: [1, 1.2, 1] }

export default function OTPInput({ code, onChange, readOnly, invalid, describedBy, verifying, reduceMotion }) {
  const id = useId()
  const animateCheck = verifying && !reduceMotion

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-sm font-bold text-heading">Verification code</label>
      <div className="group relative mt-3 max-w-[27rem] rounded-control">
        <input
          id={id}
          name="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={otpLength}
          value={code}
          readOnly={readOnly}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className="absolute inset-0 z-10 size-full cursor-text rounded-control border-0 bg-transparent p-0 text-base
            text-transparent caret-transparent selection:bg-transparent focus:outline-none autofill:opacity-0"
          onChange={event => onChange(readOtpDigits(event.currentTarget.value))}
          onPaste={event => {
            const pastedCode = readOtpDigits(event.clipboardData.getData('text'))
            if (readOnly || pastedCode.length !== otpLength) return
            event.preventDefault()
            onChange(pastedCode)
          }}
        />
        <div aria-hidden="true" className="pointer-events-none grid grid-cols-6 gap-1.5 sm:gap-2.5">
          {slots.map(index => (
            <div key={index} data-invalid={invalid}
              className="public-inset grid h-11 min-w-0 place-items-center rounded-control text-accent
                group-focus-within:border-accent data-[invalid=true]:border-accent-strong sm:h-15">
              {index < code.length && (
                <m.span className="size-2.5 rounded-full bg-current sm:size-3"
                  initial={reduceMotion ? false : { opacity: 0, scale: 0.6 }}
                  animate={animateCheck ? checking : filled}
                  transition={animateCheck
                    ? { duration: 0.65, repeat: Infinity, delay: index * 0.055, ease: 'easeInOut' }
                    : { duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }} />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
