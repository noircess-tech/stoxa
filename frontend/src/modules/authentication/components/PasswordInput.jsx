import { useState } from 'react'
import { passwordRequirements } from '../validation/registerSchema.js'
import PasswordStrengthIndicator from './PasswordStrengthIndicator.jsx'

export default function PasswordInput({ id, value, showStrength = false, 'aria-describedby': errorId, ...inputProps }) {
  const [visible, setVisible] = useState(false)
  const hintId = `${id}-hint`
  const describedBy = [showStrength && hintId, errorId].filter(Boolean).join(' ') || undefined
  const label = showStrength ? 'password' : 'password confirmation'

  return (
    <>
      <div className="relative">
        <input {...inputProps} id={id} className="registration-password" value={value}
          type={visible ? 'text' : 'password'} aria-describedby={describedBy} />
        <button type="button" aria-controls={id} aria-label={`${visible ? 'Hide' : 'Show'} ${label}`}
          className="absolute inset-y-0 right-1 my-1 rounded-lg px-2 text-xs font-semibold text-body hover:bg-raised"
          onClick={() => setVisible(previous => !previous)}>
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {showStrength && (
        <div id={hintId} className="grid gap-1.5">
          <p className="text-xs leading-relaxed text-body">{passwordRequirements}</p>
          <PasswordStrengthIndicator password={value} />
        </div>
      )}
    </>
  )
}
