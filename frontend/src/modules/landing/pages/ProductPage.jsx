import { domAnimation, LazyMotion, m, useReducedMotion } from 'framer-motion'
import Button from '../../../components/ui/Button.jsx'
import { publicPaths, registrationPaths } from '../../../constants/routePaths.js'
import { publicApplications } from '../../workspace/applications/application.registry.js'
import PlatformArchitecture from '../components/PlatformArchitecture.jsx'
import ProductModuleCatalogue, { PublicApplicationIcon } from '../components/ProductModuleCatalogue.jsx'
import PublicClosing from '../components/PublicClosing.jsx'

const operationalFlow = [
  ['procurement', 'Approve a purchase request'],
  ['inventory', 'Record goods received'],
  ['sales', 'Check stock against an order'],
  ['logistics', 'Coordinate fulfilment'],
  ['insight', 'Review authorised activity'],
].map(([id, activity]) => ({ app: publicApplications.find(item => item.id === id), activity }))
const heroApps = [
  ['inventory', 'top-10 left-[8%] -rotate-12'],
  ['procurement', 'bottom-12 left-[14%] rotate-8'],
  ['sales', 'top-16 right-[9%] rotate-12'],
  ['logistics', 'right-[13%] bottom-9 -rotate-8'],
].map(([id, position]) => ({ app: publicApplications.find(item => item.id === id), position }))

export default function ProductPage() {
  const reduced = useReducedMotion()
  return (
    <LazyMotion features={domAnimation}>
      <div className="space-y-[clamp(3.5rem,8vw,7rem)]">
        <header className="relative isolate overflow-hidden border-b border-accent/20 px-4 py-[clamp(3rem,9vw,7rem)] text-center">
          <div className="pointer-events-none absolute inset-0 -z-10 hidden sm:block" aria-hidden="true">
            {heroApps.map(({ app, position }, index) => (
              <div className={`absolute ${position}`} key={app.id}>
                <m.div animate={reduced ? undefined : { y: [0, -7, 0] }}
                  transition={{ duration: 5 + index, repeat: Infinity, ease: 'easeInOut' }}>
                  <PublicApplicationIcon app={app} className="size-12 shadow-lg shadow-canvas/55 [&_svg]:size-6 lg:size-16" />
                </m.div>
              </div>
            ))}
          </div>
          <h1 tabIndex={-1} className="mx-auto max-w-[13ch] text-[clamp(3rem,8vw,6.75rem)] leading-[.96]
            font-semibold tracking-[-.065em] text-heading outline-none">One platform. Built differently.</h1>
          <p className="mt-5 text-lg leading-relaxed sm:text-xl">Everything your business needs to work together.</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button to={registrationPaths.account}>Get Started</Button>
            <Button to="#platform" variant="outline" preventScrollReset>Explore Platform</Button>
          </div>
        </header>

        <section id="platform" tabIndex={-1} aria-labelledby="platform-title"
          className="grid scroll-mt-8 gap-5 outline-none lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-12">
          <h2 id="platform-title" className="section-heading max-w-[22ch]">
            Businesses aren’t built in isolation. Their software shouldn’t be either.
          </h2>
          <p className="text-base leading-relaxed sm:text-lg">
            STOXA brings applications, people, information, and processes into one environment. Start with the applications your teams need.
            The platform is designed to adapt to your departments, branches, and responsibilities as your business changes.
          </p>
        </section>

        <ProductModuleCatalogue />
        <PlatformArchitecture />

        <section aria-labelledby="connected-operations">
          <h2 id="connected-operations" className="section-heading">One business. One connected ecosystem.</h2>
          <p className="mt-3 max-w-2xl leading-relaxed">
            In this example, an approved purchase supports stock, sales, and fulfilment. Branches and departments work within their responsibilities,
            while authorised staff can review organisation-wide activity according to configured policies.
          </p>
          <ol aria-label="Example purchasing and fulfilment process" className="mt-7 grid border-y border-accent/20 sm:grid-cols-5">
            {operationalFlow.map(({ app, activity }, index) => (
              <m.li key={app.id} initial={reduced ? false : { opacity: 0, y: 4 }}
                whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.2, delay: reduced ? 0 : index * 0.07 }}
                className="relative flex min-w-0 items-center gap-3 border-b border-accent/15 p-3 last:border-0 sm:block sm:border-0 sm:py-5">
                <PublicApplicationIcon app={app} className="size-10" />
                {index < operationalFlow.length - 1 && <span className="absolute top-10 right-0 left-16 hidden h-px bg-accent/30 sm:block" aria-hidden="true" />}
                <div className="sm:mt-3">
                  <p className="font-semibold text-heading">{app.name}</p>
                  <p className="mt-1 text-sm">{activity}</p>
                </div>
              </m.li>
            ))}
          </ol>
          <Button to={publicPaths.demo} variant="outline" className="mt-6">View Demo</Button>
        </section>

        <PublicClosing title="Your business. Your way. Your STOXA."
          description="Enterprise software designed around the way your organization operates." />
      </div>
    </LazyMotion>
  )
}
