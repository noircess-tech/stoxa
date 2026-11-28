import Card from '../../../components/ui/Card.jsx'

const dateFormat = new Intl.DateTimeFormat('en-KE', { dateStyle: 'long', timeZone: 'Africa/Nairobi' })

export default function RenewalDateCard({ renewsAt }) {
  const date = typeof renewsAt === 'string' ? Date.parse(renewsAt) : NaN
  if (!Number.isFinite(date)) return null

  return (
    <Card as="section" surface="inset">
      <h2 className="font-bold text-heading">Next renewal</h2>
      <time className="mt-2 block text-sm text-body" dateTime={renewsAt}>{dateFormat.format(date)}</time>
    </Card>
  )
}
