import Button from '../../../components/ui/Button.jsx'
import { publicPaths, registrationPaths } from '../../../constants/routePaths.js'

export default function PublicClosing({ title, description }) {
  return (
    <section className="border-t border-accent/20 py-[clamp(3rem,7vw,6rem)]">
      <h2 className="section-heading max-w-[23ch]">{title}</h2>
      <p className="mt-4 max-w-xl text-base leading-relaxed sm:text-lg">{description}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button to={registrationPaths.account}>Get Started</Button>
        <Button to={publicPaths.pricing} variant="outline">Explore Pricing</Button>
      </div>
    </section>
  )
}
