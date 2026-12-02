import Button from '../../../components/ui/Button.jsx'

export default function PricingJumpLink({ to, children }) {
  return (
    <Button to={to} variant="outline" className="px-3.5!" preventScrollReset>
      {children}
    </Button>
  )
}
