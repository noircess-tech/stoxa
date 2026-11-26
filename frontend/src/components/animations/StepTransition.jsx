import SlideIn from './SlideIn.jsx'

export default function StepTransition({ step, children, className }) {
  return <SlideIn key={step} className={className}>{children}</SlideIn>
}
