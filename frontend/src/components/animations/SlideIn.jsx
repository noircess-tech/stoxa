import FadeIn from './FadeIn.jsx'

export default function SlideIn({ children, className }) {
  return <FadeIn offset={8} className={className}>{children}</FadeIn>
}
