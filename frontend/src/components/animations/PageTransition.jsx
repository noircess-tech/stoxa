import { useLocation } from 'react-router-dom'
import FadeIn from './FadeIn.jsx'

export default function PageTransition({ children, className }) {
  const { pathname } = useLocation()

  return <FadeIn key={pathname} className={className}>{children}</FadeIn>
}
