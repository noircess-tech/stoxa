import { Link } from 'react-router-dom'

const variants = {
  primary: 'public-action public-action-primary',
  secondary: 'public-action public-action-secondary',
  text: 'text-action',
}

export default function Button({ children, to, variant = 'primary', className = '', type = 'button', ...props }) {
  const styling = variants[variant] + ' cursor-pointer disabled:cursor-default disabled:opacity-60 ' + className

  return to ? (
    <Link {...props} to={to} className={styling}>{children}</Link>
  ) : (
    <button {...props} type={type} className={styling}>{children}</button>
  )
}
