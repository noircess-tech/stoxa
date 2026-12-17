import { meetsPasswordRequirements } from '../validation/passwordSchema.js'

const ratings = [
  { label: 'Weak', width: 'w-1/3', tone: 'bg-accent' },
  { label: 'Fair', width: 'w-2/3', tone: 'bg-body' },
  { label: 'Strong', width: 'w-full', tone: 'bg-heading' },
]

function estimateStrength(password) {
  const length = [...password].length
  const variedCharacters = new Set(password.toLowerCase()).size
  if (!meetsPasswordRequirements(password) || variedCharacters < 5 ||
    /^(password|qwerty|letmein|stoxa|12345)/i.test(password)) return ratings[0]
  if (length >= 20 && variedCharacters >= 8) return ratings[2]
  return ratings[1]
}

export default function PasswordStrengthIndicator({ password }) {
  const rating = estimateStrength(password)

  return (
    <>
      <p aria-live="polite" className="text-xs text-body">
        {password && <>Estimated strength <strong className="text-heading">{rating.label}</strong></>}
      </p>
      {password && (
        <div aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-raised">
          <div className={`h-full rounded-full ${rating.width} ${rating.tone}`} />
        </div>
      )}
    </>
  )
}
