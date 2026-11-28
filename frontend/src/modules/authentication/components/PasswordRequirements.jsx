import { passwordRequirements } from '../validation/passwordSchema.js'

export default function PasswordRequirements() {
  return <p className="text-xs leading-relaxed text-body">{passwordRequirements}</p>
}
