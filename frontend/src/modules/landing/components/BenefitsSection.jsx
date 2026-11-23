import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'

const benefits = [
  {
    title: 'Everything You Need. One Connected Place.',
    description: "Stop jumping between spreadsheets, applications, and endless conversations just to understand what's happening in your business. STOXA brings your essential operations and information together, making it easier to stay organised and in control.",
  },
  {
    title: 'Spend Less Time on Repetitive Work.',
    description: "Your team's time is too valuable to spend on tasks that could be simplified. STOXA helps streamline routine processes, reduce unnecessary manual work, and free your people to focus on activities that move the business forward.",
  },
  {
    title: "Know What's Happening. When It Matters.",
    description: "You shouldn't have to wait for reports or chase different departments for answers. STOXA is designed to give you clearer visibility into your operations, helping you identify challenges, track progress, and make decisions with greater confidence.",
  },
  {
    title: 'Keep Everyone Moving in the Same Direction.',
    description: 'When teams work with disconnected information, mistakes happen and progress slows. STOXA helps connect workflows, departments, and information so everyone can work with greater clarity, coordination, and accountability.',
  },
  {
    title: 'Grow Without the Growing Pains.',
    description: "As your business expands, managing operations shouldn't become increasingly complicated. STOXA is designed to adapt to changing needs, helping you manage new processes, growing teams, and evolving business demands without unnecessary complexity.",
  },
  {
    title: 'Stay in Control Without Managing Every Detail.',
    description: "Running a business shouldn't require you to oversee every task personally. STOXA helps establish clearer processes, responsibilities, and operational oversight so you can spend less time following up and more time leading.",
  },
]

export default function BenefitsSection() {
  const reduceMotion = useReducedMotion()

  return (
    <section id="benefits" aria-labelledby="benefits-title"
      className="mt-[clamp(2.5rem,7vw,5rem)] rounded-[clamp(1.25rem,3vw,2rem)] border border-white/90
        bg-linear-to-br from-white/90 to-[#eee9ff]/60 p-[clamp(1.125rem,4.5vw,3.25rem)]
        shadow-[0_24px_62px_-45px_#4e217971] backdrop-blur-lg">
      <header className="grid items-end gap-4 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
        <div>
          <p className="text-xs font-bold tracking-[0.14em] text-[#60278f] uppercase">Why STOXA</p>
          <h2 id="benefits-title" className="mt-3 text-[clamp(1.9rem,4.25vw,3.5rem)] leading-[1.04]
            font-[750] tracking-[-0.05em] text-pretty">
            Less Time Managing Operations.{' '}
            <span className="block text-[#6926a4]">More Time Growing Your Business.</span>
          </h2>
        </div>
        <p className="max-w-[55ch] text-[clamp(1rem,1.35vw,1.125rem)] leading-relaxed text-[#51445e]">
          Your business has enough challenges. Managing daily operations shouldn't be one of them. From chasing updates
          and switching between systems to dealing with repetitive tasks and scattered information, small inefficiencies
          can quickly become costly. STOXA is designed to bring order to the complexity, helping your teams work smarter,
          make confident decisions, and focus on what matters most.
        </p>
      </header>

      <LazyMotion features={domAnimation}>
        <m.ul
          aria-label="Key benefits"
          className="mt-7 grid gap-px overflow-hidden rounded-2xl border border-[#e5d8ef] bg-[#e5d8ef]
            sm:mt-9 sm:grid-cols-2 lg:grid-cols-3"
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.3, ease: 'easeOut' }}
        >
          {benefits.map(({ title, description }) => (
            <li key={title} className="bg-[#fbfaff] p-5 sm:p-6">
              <h3 className="max-w-[28ch] text-lg leading-snug font-bold text-[#481474]">{title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#51445e]">{description}</p>
            </li>
          ))}
        </m.ul>
      </LazyMotion>

      <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:flex-wrap">
        <a className="public-action public-action-primary" href="#modules">Discover What STOXA Can Do</a>
        <a className="public-action public-action-secondary" href="#product">Explore Solutions</a>
      </div>
    </section>
  )
}
