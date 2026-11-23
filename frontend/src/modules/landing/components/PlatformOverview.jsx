import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { registrationPaths } from '../../../constants/routePaths.js'

const retailWorkflow = [
  {
    title: 'Record a sale',
    description: 'Use Point of Sale to record what a customer buys and capture the payment at checkout.',
  },
  {
    title: 'Check stock',
    description: 'Use Inventory to see what is on hand and what needs replenishing.',
  },
  {
    title: 'Review sales activity',
    description: 'Use Sales to review transaction records and see what customers are buying.',
  },
]

export default function PlatformOverview() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      className="mt-[clamp(2.5rem,7vw,5rem)] scroll-mt-6 rounded-[clamp(1.25rem,3vw,2rem)]
        border border-white/90 bg-white/65 p-[clamp(1.25rem,5vw,3.5rem)] shadow-[0_18px_55px_-42px_#4e217970]
        backdrop-blur-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6926a4]"
      id="product"
      tabIndex={-1}
      aria-labelledby="platform-title"
    >
      <header className="grid gap-4 lg:grid-cols-2 lg:items-end lg:gap-10">
        <h2 id="platform-title"
          className="max-w-[17ch] text-[clamp(1.9rem,4.5vw,3.4rem)] leading-[1.05] font-[740] tracking-[-0.05em] text-balance">
          One platform for your operations
        </h2>
        <p className="max-w-[52ch] text-[clamp(1rem,1.5vw,1.125rem)] leading-relaxed text-[#51445e]">
          Bring sales, stock, and other business operations into one workspace. Choose the modules your organisation
          needs and give teams access to the information they use every day.
        </p>
      </header>

      <div className="mt-8 border-t border-[#e5d8ef] pt-6 sm:mt-10 sm:pt-8">
        <h3 className="text-lg font-bold">A typical retail workflow</h3>
        <LazyMotion features={domAnimation}>
          <m.ol
            className="mt-4 grid gap-3 sm:grid-cols-3"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: reduceMotion ? 0 : 0.3, ease: 'easeOut' }}
          >
            {retailWorkflow.map(({ title, description }) => (
              <li key={title} className="rounded-2xl border border-[#e8dcf1] bg-white/75 p-4 sm:p-5">
                <h4 className="font-bold text-[#481474]">{title}</h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[#51445e]">{description}</p>
              </li>
            ))}
          </m.ol>
        </LazyMotion>
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-[#51445e]">
          Point of Sale, Inventory, and Sales are included in all four plans.
        </p>
        <Link className="public-action public-action-primary shrink-0" to={registrationPaths.account}>
          Get Started <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
  )
}
