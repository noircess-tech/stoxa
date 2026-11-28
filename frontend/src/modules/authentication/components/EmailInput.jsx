import Input from '../../../components/ui/Input.jsx'

export default function EmailInput({ autoComplete = 'email', ...props }) {
  return <Input {...props} type="email" autoComplete={autoComplete} autoCapitalize="none" spellCheck={false} />
}
