import { AnimatePresence, domMax, LazyMotion, m, useReducedMotion } from 'framer-motion'
import { BriefcaseBusiness, Factory, Leaf, Search, Store, Truck, Utensils, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import Button from '../../../components/ui/Button.jsx'
import { pricingConfigurationAnchor, publicPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'
import LandingTabList from '../components/LandingTabList.jsx'
import ProductModuleCatalogue, { PublicApplicationIcon } from '../components/ProductModuleCatalogue.jsx'
import PublicClosing from '../components/PublicClosing.jsx'
import { industries, industryCategories } from '../data/industryRegistry.js'
import { formatCapacity, industryStack, recommendIndustryPlan } from '../data/industryWorkflows.js'

const directoryIcons = {
  Commerce: Store, 'Supply Chain': Truck, Industrial: Factory, 'Food & Hospitality': Utensils,
  'Services & Institutions': BriefcaseBusiness, 'Specialised Industries': Leaf,
}

function IndustryPlan({ example }) {
  const { publicCatalogue, publicCatalogueLoading } = useSubscriptionConfiguration()
  const recommendation = !publicCatalogueLoading && publicCatalogue && example &&
    recommendIndustryPlan(example, industryStack(example), publicCatalogue)
  if (!recommendation) return <Button variant="outline" className="mt-5" to={publicPaths.demo}>View Demo</Button>
  const { plan, monthlyMinor, addons } = recommendation
  const capacity = Object.entries(example.capacity).map(([key, count]) => formatCapacity(key, count)).join(', ')
  return (
    <div className="mt-5 border-t border-accent/25 pt-4">
      <p className="text-sm">{example.label} example · {capacity}</p>
      <p className="mt-1 text-sm font-semibold text-heading">{plan.name} · {formatKes(monthlyMinor)} / month</p>
      {addons.length > 0 && <p className="mt-1 text-xs">Includes {addons.map(addon => addon.name).join(', ')}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" to={withPreferredPlan(publicPaths.pricing, plan.code) +
          (publicCatalogue.enabled ? pricingConfigurationAnchor : '#subscription-plans')}>
          {publicCatalogue.enabled ? 'Configure this plan' : 'View this plan'}
        </Button>
        <Button variant="ghost" to={publicPaths.demo}>View Demo</Button>
      </div>
    </div>
  )
}

export default function IndustriesPage() {
  const [activeId, setActiveId] = useState(industries[0].id)
  const [category, setCategory] = useState(industryCategories[0])
  const [query, setQuery] = useState('')
  const showcase = useRef(null)
  const reduced = useReducedMotion()
  const active = industries.find(industry => industry.id === activeId)
  const tabs = industries.filter(industry => industry.core || industry.id === activeId)
  const terms = query.trim().toLowerCase().split(/\s+/)
  const shown = industries.filter(industry => (category === industryCategories[0] || industry.category === category) &&
    terms.every(term => (industry.label + ' ' + industry.aliases).toLowerCase().includes(term)))
  const photoPath = import.meta.env.BASE_URL + 'images/industries/' + activeId
  const transition = { duration: reduced ? 0 : 0.22, ease: 'easeOut' }

  function openIndustry(id) {
    setActiveId(id)
    requestAnimationFrame(() => {
      showcase.current?.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth', block: 'start' })
      document.getElementById('industry-' + id)?.focus({ preventScroll: true })
    })
  }

  return (
    <LazyMotion features={domMax}>
      <div className="min-w-0 space-y-[clamp(3.5rem,7vw,6rem)]">
        <section ref={showcase} id="industry-showcase" aria-labelledby="industries-title" className="min-w-0 scroll-mt-6">
          <header className="pt-[clamp(1.5rem,5vw,4rem)] pb-5">
            <h1 id="industries-title" tabIndex={-1} className="text-[clamp(2.55rem,7vw,5.75rem)] leading-[.98]
              font-semibold tracking-[-.055em] text-heading outline-none">
              Different industries.{' '}<span className="block">One platform.</span>
            </h1>
            <p className="mt-4 text-lg">Designed for the way your business operates.</p>
          </header>
          <LandingTabList id="industry" label="Industry showcase" tabs={tabs} activeId={activeId} onChange={setActiveId} underline />
          <div id="industry-panel" role="tabpanel" aria-labelledby={'industry-' + activeId} tabIndex={0}
            className="stoxa-nav-glass mt-2 grid min-w-0 overflow-hidden lg:grid-cols-[1.2fr_1fr]">
            <div className="relative isolate min-h-48 bg-surface sm:aspect-[2.15] lg:aspect-auto">
              <AnimatePresence initial={false}>
                <m.img key={activeId} src={photoPath + '-720.webp'} srcSet={photoPath + '-720.webp 720w, ' + photoPath + '-1440.webp 1440w'}
                  sizes="(min-width: 1024px) 630px, 95vw" alt={active.alt} width={1440} height={936}
                  initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={transition}
                  className="absolute inset-0 h-full w-full object-cover" />
              </AnimatePresence>
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-canvas/30 to-transparent" />
            </div>
            <m.div key={activeId} initial={reduced ? false : { opacity: 0.5, y: 5 }} animate={{ opacity: 1, y: 0 }}
              transition={transition} className="p-5 sm:p-8">
              <p className="text-sm font-semibold text-body">{active.label}</p>
              <h2 className="mt-2 max-w-[22ch] text-2xl font-semibold tracking-tight text-heading sm:text-4xl">{active.headline}</h2>
              <p className="mt-3 max-w-[48ch] leading-relaxed">{active.description}</p>
              <ul aria-label="Relevant applications" className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
                {active.applications.map(app => (
                  <li key={app.id} className="inline-flex items-center gap-1.5 text-sm text-heading">
                    <PublicApplicationIcon app={app} className="size-7 [&_svg]:size-4" />{app.name}
                  </li>
                ))}
              </ul>
              <IndustryPlan example={active.example} />
            </m.div>
          </div>
        </section>

        <section aria-labelledby="directory-title" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="directory-title" className="section-heading">Find your industry.</h2>
            <div className="flex min-h-11 w-full max-w-xs items-center gap-2 rounded-control border border-accent/35 bg-surface px-3
              focus-within:border-accent">
              <Search size={18} strokeWidth={1.5} aria-hidden="true" />
              <input type="search" aria-label="Search industries" placeholder="Search industries" value={query} onChange={event => setQuery(event.target.value)}
                className="min-w-0 flex-1 bg-transparent py-2 text-sm text-heading outline-none [&::-webkit-search-cancel-button]:appearance-none" />
              {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}
                className="grid size-9 shrink-0 place-items-center rounded-control hover:bg-panel">
                <X size={17} strokeWidth={1.5} aria-hidden="true" />
              </button>}
            </div>
          </div>
          <div role="group" aria-label="Industry categories" className="mt-4 flex gap-1 overflow-x-auto border-b border-accent/20">
            {industryCategories.map(name => (
              <Button key={name} variant="ghost" aria-pressed={category === name} onClick={() => setCategory(name)}
                className="shrink-0 whitespace-nowrap px-3! aria-pressed:border-accent/50 aria-pressed:text-heading">{name}</Button>
            ))}
          </div>
          {shown.length > 0 ? (
            <ul aria-label="Industries" className="mt-2 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map(({ id, label, category: group }) => {
                const Icon = directoryIcons[group]
                return (
                  <m.li key={id} layout={reduced ? false : 'position'} transition={transition} className="border-b border-accent/20">
                    <button type="button" aria-pressed={activeId === id} onClick={() => openIndustry(id)}
                      className="flex min-h-14 w-full items-center gap-3 rounded-control px-2 text-left text-sm font-medium text-body
                        motion-safe:transition-colors hover:bg-panel/40 aria-pressed:text-heading focus-visible:outline-2 focus-visible:outline-accent">
                      <Icon size={20} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />
                      <span>{label}</span>
                      {activeId === id && <span className="ml-auto size-1.5 rounded-full bg-accent" aria-hidden="true" />}
                    </button>
                  </m.li>
                )
              })}
            </ul>
          ) : <p role="status" className="py-7">No matching industries. Try another search or category.</p>}
        </section>
        <ProductModuleCatalogue compact />
        <PublicClosing title="Whatever your industry. Make it work better."
          description="One connected platform for your people, processes and operations." />
      </div>
    </LazyMotion>
  )
}
