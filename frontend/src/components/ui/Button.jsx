import { Link } from 'react-router-dom'

const variants = {
  primary: 'public-action public-action-primary',
  secondary: 'public-action public-action-secondary',
  outline: 'public-action public-action-outline',
  ghost: 'public-action public-action-ghost',
  text: 'text-action',
}

export default function Button({ children, to, href, variant = 'primary', className = '', type = 'button', ...props }) {
  const styling = variants[variant] + ' cursor-pointer disabled:cursor-default disabled:opacity-60 ' + className

  if (to) return <Link {...props} to={to} className={styling}>{children}</Link>
  if (href) return <a {...props} href={href} className={styling}>{children}</a>
  return <button {...props} type={type} className={styling}>{children}</button>
}
