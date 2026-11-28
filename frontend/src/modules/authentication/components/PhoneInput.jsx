import Input from '../../../components/ui/Input.jsx'

export default function PhoneInput({ autoComplete = 'tel', ...props }) {
  return <Input {...props} type="tel" inputMode="tel" autoComplete={autoComplete} />
}
