import { AnimatePresence, domAnimation, LazyMotion, m, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { formatKes, previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import Button from '../../../components/ui/Button.jsx'
import Modal from '../../../components/ui/Modal.jsx'
import { publicPaths, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { sitePreviewBase } from '../../onboarding-preview/previewConfig.js'
import ModuleIcon from '../components/ModuleIcon.jsx'
import PricingCard from '../components/PricingCard.jsx'
import PricingJumpLink from '../components/PricingJumpLink.jsx'
import WorkspaceIcon from '../../workspace/components/WorkspaceIcon.jsx'
import ConfigurationBillingCycle from '../../subscriptions/components/ConfigurationBillingCycle.jsx'
import ConfigurationControls, { canSelectModule } from '../../subscriptions/components/ConfigurationControls.jsx'
import ConfigurationTotals from '../../subscriptions/components/ConfigurationTotals.jsx'
import ConfiguredComparison from '../../subscriptions/components/ConfiguredComparison.jsx'
import { comparisonPlanLink } from '../../subscriptions/components/PlanComparisonTable.jsx'
import { calculateConfiguration, emptyConfiguration, priceFor, reconcileConfiguration } from '../../subscriptions/data/subscriptionConfiguration.js'
import { enterprise, foundation, pricingFaq } from '../../subscriptions/data/pricingContent.js'
import { trialVerificationAmountMinor } from '../../subscriptions/services/subscriptionLifecycle.js'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'

const audienceByPlan = new Map(previewPlans.map(plan => [plan.code, plan.audience]))
const pricingNavigation = [
  ['Plans', '#subscription-plans'], ['Compare', '#platform-comparison'],
  ['Add-ons', '#module-addons'], ['Configure', '#build-subscription'], ['FAQ', '#pricing-faq'],
]

function Section({ id, title, description, action, children, className = '' }) {
  return (
    <section id={id} aria-labelledby={id + '-heading'} tabIndex={-1} className={'scroll-mt-8 focus:outline-none ' + className}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <h2 id={id + '-heading'} className="text-2xl font-bold tracking-[-.035em] text-heading sm:text-3xl">{title}</h2>
          {description && <p className="mt-2 text-sm leading-relaxed text-body sm:text-base">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function AddonList({ addons, cycle, plans, selected, onConfigure, onRemove }) {
  const module = Boolean(plans)
  const period = cycle === 'ANNUAL' ? 'year' : 'month'
  return (
    <ul className="divide-y divide-accent/20 rounded-card border border-accent/30 bg-surface/70">
      {addons.map(addon => (
        <li key={addon.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3 p-4 sm:grid-cols-[minmax(0,1fr)_8rem_7.5rem] sm:items-center sm:px-5">
          <div className="flex min-w-0 gap-3">
            {module ? <span className="hidden shrink-0 sm:block"><ModuleIcon icon={addon.icon} /></span> :
              <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-panel text-heading sm:grid"><WorkspaceIcon name={addon.icon} /></span>}
            <div>
              <h3 className="text-sm font-bold text-heading sm:text-base">{addon.name}</h3>
              <p className="mt-0.5 text-sm leading-relaxed">{addon.description}</p>
              {module && <p className="mt-1.5 text-xs leading-relaxed">
                {addon.eligible.map(code => plans.find(plan => plan.code === code)?.name).filter(Boolean).join(', ')}
                {!addon.released && ' · Forthcoming'}
              </p>}
            </div>
          </div>
          <p className="text-right text-sm font-semibold text-heading tabular-nums">
            {formatKes(priceFor(addon, cycle))}
            <span className="mt-0.5 block text-xs font-normal text-body">{module ? 'per ' + period : 'per unit / ' + period}</span>
          </p>
          {selected?.includes(addon.id) ? (
            <Button variant="secondary" className="col-span-2 justify-self-start px-3! sm:col-auto sm:justify-self-end"
              aria-label={'Remove ' + addon.name} onClick={() => onRemove(addon.id)}>Remove</Button>
          ) : (
            <Button variant="secondary" className="col-span-2 justify-self-start px-3! sm:col-auto sm:justify-self-end"
              aria-label={(module ? 'Add ' : 'Configure ') + addon.name} onClick={() => onConfigure(addon)}>
              {module ? 'Add' : 'Configure'}
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}

export default function ConfiguredPricingPage({ catalogue }) {
  const { draft, saveDraft } = useSubscriptionConfiguration()
  const { hash } = useLocation()
  const [configuration, setConfiguration] = useState(() => draft
    ? reconcileConfiguration(catalogue, draft) : emptyConfiguration())
  const [reset, setReset] = useState(false)
  const [openQuestion, setOpenQuestion] = useState(null)
  const [notice, setNotice] = useState('')
  const reduceMotion = useReducedMotion()
  const cycle = configuration.billingCycle
  const calculation = calculateConfiguration(catalogue, configuration)

  function update(next) {
    const reconciled = reconcileConfiguration(catalogue, next)
    if (next.capacity.warehouses && !reconciled.capacity.warehouses) {
      setNotice('Additional warehouse capacity was removed because Warehouse access is required.')
    }
    setConfiguration(reconciled)
    saveDraft(reconciled, false)
  }

  function choosePlan(code) {
    const next = reconcileConfiguration(catalogue, configuration, code)
    if (next.moduleAddons.length < configuration.moduleAddons.length) {
      setNotice('The new plan includes some selected modules. Their separate add-on charges were removed.')
    } else {
      setNotice('')
    }
    update(next)
  }

  function updateCycle(billingCycle) {
    update({ ...configuration, billingCycle })
  }

  function configure(code, addon) {
    setNotice('')
    const next = reconcileConfiguration(catalogue, configuration, code)
    if (addon.eligible) {
      if (!addon.eligible.includes(code)) setNotice(addon.name + ' is included in this plan.')
      else if (!canSelectModule(catalogue, addon)) setNotice(addon.name + ' is forthcoming.')
      else if (!next.moduleAddons.includes(addon.id)) next.moduleAddons.push(addon.id)
    }
    update(next)
    requestAnimationFrame(() => {
      const section = document.getElementById('build-subscription')
      const target = document.getElementById('configure-' + (addon.key ?? addon.id))
      const destination = target ?? section
      destination?.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' })
      const input = target?.querySelector('input:not(:disabled)')
      if (input) input.focus({ preventScroll: true })
      else section?.focus({ preventScroll: true })
    })
  }

  function removeAddon(id) {
    setNotice('')
    update({ ...configuration, moduleAddons: configuration.moduleAddons.filter(addon => addon !== id) })
  }

  function start(plan, compact = false) {
    const next = reconcileConfiguration(catalogue, configuration, plan.code)
    const to = withPreferredPlan(registrationPaths.account, plan.code)
    const props = {
      className: compact ? comparisonPlanLink : 'public-action public-action-primary w-full',
      'aria-label': 'Choose ' + plan.name,
      onClick: () => saveDraft(next, false),
    }
    const label = compact ? <>Choose<span className="hidden lg:inline">{plan.name}</span>
      <WorkspaceIcon name="arrow" className="hidden size-3.5 shrink-0 sm:block" /></> : 'Choose ' + plan.name
    return catalogue.enabled ? <Link to={to} {...props}>{label}</Link> :
      <a href={sitePreviewBase + to} {...props}>{label}</a>
  }

  const billing = label => <ConfigurationBillingCycle value={cycle} onChange={updateCycle} label={label} />
  const selectedPlan = catalogue.plans.find(plan => plan.code === configuration.planCode)

  return (
    <LazyMotion features={domAnimation}>
      <div className="space-y-13 sm:space-y-17">
        <div className="space-y-6 sm:space-y-7">
          <header className="public-glass relative overflow-hidden rounded-panel px-5 py-7 sm:px-9 sm:py-9">
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-accent/75" />
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
              <div>
                <h1 tabIndex={-1} className="text-[clamp(2.65rem,5vw,3.7rem)] leading-none font-[740] tracking-[-.055em] text-heading focus:outline-none">Pricing</h1>
                <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base">
                  Compare all four STOXA plans. Prices are in Kenyan shillings for one organisation.
                </p>
              </div>
              <div>
                <p aria-hidden="true" className="mb-1.5 text-xs font-semibold text-body">Billing cycle</p>
                {billing('Plan billing cycle')}
              </div>
            </div>
            <nav aria-label="Pricing sections" className="mt-5 flex flex-wrap gap-1 border-t border-accent/25 pt-3">
              {pricingNavigation.map(([label, to]) => (
                <Link key={to} to={to} preventScrollReset aria-current={hash === to ? 'location' : undefined}
                  className="inline-flex min-h-10 items-center rounded-lg px-2.5 text-sm font-semibold text-body hover:bg-panel hover:text-heading aria-[current=location]:bg-panel aria-[current=location]:text-heading">
                  {label}
                </Link>
              ))}
            </nav>
          </header>

          <section id="subscription-plans" aria-labelledby="subscription-plans-heading" tabIndex={-1} className="scroll-mt-8 focus:outline-none">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
              <h2 id="subscription-plans-heading" className="text-xl font-bold tracking-tight text-heading">Subscription plans</h2>
              <PricingJumpLink to="#platform-comparison">Compare plans</PricingJumpLink>
            </div>
            <m.ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
              initial={reduceMotion ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .24 }}>
              {catalogue.plans.map(plan => (
                <li key={plan.code} className="min-w-0">
                  <PricingCard plan={{ ...plan, audience: audienceByPlan.get(plan.code) ?? plan.description }} annual={cycle === 'ANNUAL'}>
                    <div className="mt-4 space-y-2">
                      {start(plan)}
                      <Link to="#build-subscription" preventScrollReset onClick={() => choosePlan(plan.code)}
                        className="flex min-h-10 items-center justify-center gap-2 rounded-lg border border-accent/30 bg-surface/55 px-2 text-center text-xs font-semibold text-heading hover:border-accent hover:bg-panel">
                        Configure {plan.name}<WorkspaceIcon name="arrow" className="size-3.5 shrink-0" />
                      </Link>
                    </div>
                  </PricingCard>
                </li>
              ))}
            </m.ul>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-xs leading-relaxed">
              {catalogue.trialVerificationAmountMinor === trialVerificationAmountMinor && (
                <p>Eligible Enterprise trials require {formatKes(trialVerificationAmountMinor)} card verification.</p>
              )}
              {!catalogue.enabled && <p className="text-body/90">Proposed entitlements and add-on prices</p>}
            </div>
          </section>
        </div>

        <Section id="platform-foundation" title="Included in every plan">
          <ul className="grid grid-cols-1 gap-x-6 gap-y-5 rounded-card border border-accent/30 bg-surface/70 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
            {foundation.map(([icon, title, description]) => (
              <li key={title} className="flex min-w-0 items-start gap-3">
                <WorkspaceIcon name={icon} className="mt-0.5 size-5 shrink-0 text-body" />
                <div>
                  <h3 className="text-sm font-bold text-heading">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="platform-comparison" title="Compare plan inclusions"
          description="Compare modules and capacity by plan. Expand a category to see its details."
          action={<PricingJumpLink to="#subscription-plans" back>Back to plans</PricingJumpLink>}>
          <ConfiguredComparison catalogue={catalogue} cycle={cycle} onConfigure={configure}
            renderBilling={() => billing('Comparison billing cycle')} renderStart={start} />
        </Section>

        <Section id="module-addons" title="Module add-ons">
          <AddonList addons={catalogue.moduleAddons} cycle={cycle} plans={catalogue.plans} selected={configuration.moduleAddons}
            onRemove={removeAddon} onConfigure={addon => configure(configuration.planCode, addon)} />
        </Section>

        <Section id="capacity-addons" title="Capacity add-ons">
          <AddonList addons={catalogue.capacityAddons} cycle={cycle}
            onConfigure={addon => configure(configuration.planCode, addon)} />
        </Section>

        <Section id="build-subscription" title="Configure your subscription"
          description="Choose a plan and add the modules or capacity your organisation needs.">
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-6">
              <fieldset>
                <legend className="mb-3 text-base font-bold text-heading">Subscription plan</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {catalogue.plans.map(plan => (
                    <label key={plan.code} className="flex cursor-pointer items-start gap-3 rounded-control border border-accent/30 bg-surface p-3 has-checked:border-accent has-checked:bg-panel/75">
                      <input type="radio" name="configurator-plan" value={plan.code} checked={plan.code === configuration.planCode}
                        onChange={() => choosePlan(plan.code)} className="mt-1 accent-accent" />
                      <span><strong className="block text-heading">{plan.name}</strong>
                        <span className="text-sm">{formatKes(priceFor(plan, cycle))} · {plan.moduleCodes.length} modules</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {billing('Configurator billing cycle')}
              {notice && <p role="status" className="text-sm">{notice}</p>}
              <ConfigurationControls catalogue={catalogue} configuration={configuration} calculation={calculation} onChange={update} />
              <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 rounded-control border border-accent/55 bg-panel px-3 py-2.5 shadow-lg lg:hidden">
                <p className="text-xs text-body">Estimated total
                  <span className="block text-sm font-bold text-heading tabular-nums">
                    {formatKes(calculation.totalMinor)} / {cycle === 'ANNUAL' ? 'year' : 'month'}
                  </span>
                </p>
                <PricingJumpLink to="#configuration-estimate">View estimate</PricingJumpLink>
              </div>
            </div>
            <div id="configuration-estimate" tabIndex={-1} className="scroll-mt-8 focus:outline-none lg:sticky lg:top-6">
              <ConfigurationTotals catalogue={catalogue} calculation={calculation}>
                <p className="text-sm">{calculation.includedModuleCodes.length} included modules · {calculation.moduleLines.length} selected add-ons</p>
                {calculation.moduleLines.length > 0 && <ul className="list-disc pl-4 text-sm">{calculation.moduleLines.map(line => <li key={line.id}>{line.name}</li>)}</ul>}
                {calculation.issues.length > 0 && <p role="alert" className="text-sm">{calculation.issues.join(' ')}</p>}
                {!calculation.issues.length && start(selectedPlan)}
                <Button variant="text" onClick={() => setReset(true)}>Reset configuration</Button>
              </ConfigurationTotals>
            </div>
          </div>
        </Section>

        <section id="enterprise" aria-labelledby="enterprise-heading" className="grid items-start gap-6 rounded-card border border-accent/35 bg-panel/65 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div>
            <h2 id="enterprise-heading" className="text-2xl font-bold tracking-tight text-heading sm:text-3xl">Enterprise</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed">For organisations managing multiple locations, larger teams or a more involved implementation.</p>
            <Button className="mt-4" to={publicPaths.contact}>Contact sales</Button>
          </div>
          <ul className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            {enterprise.map(([, title, detail]) => <li key={title}>
              <h3 className="text-sm font-bold text-heading">{title}</h3>
              <p className="mt-0.5 text-sm leading-relaxed">{detail}</p>
            </li>)}
          </ul>
        </section>

        <Section id="pricing-faq" title="Pricing and billing questions">
          <div className="divide-y divide-accent/25 border-y border-accent/30">
            {pricingFaq(catalogue.trialVerificationAmountMinor).map(([question, answer], index) => <div key={question}>
              <h3><button type="button" className="flex min-h-13 w-full items-center justify-between gap-3 py-3 text-left text-sm font-semibold text-heading sm:text-base"
                aria-expanded={openQuestion === index} aria-controls={'pricing-answer-' + index}
                onClick={() => setOpenQuestion(openQuestion === index ? null : index)}>
                {question}<span className="text-lg leading-none text-body" aria-hidden="true">{openQuestion === index ? '−' : '+'}</span>
              </button></h3>
              <div id={'pricing-answer-' + index}><AnimatePresence initial={false}>
                {openQuestion === index && <m.p initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
                  className="max-w-3xl pb-4 text-sm leading-relaxed">{answer}</m.p>}
              </AnimatePresence></div>
            </div>)}
          </div>
        </Section>

        <section id="get-started" aria-labelledby="get-started-heading"
          className="flex flex-wrap items-center justify-between gap-4 border-t border-accent/35 pt-6">
          <div>
            <h2 id="get-started-heading" className="text-xl font-bold tracking-tight text-heading">Ready to choose a plan?</h2>
            <p className="mt-1 text-sm">Review the options above or talk to STOXA about what you need.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="#subscription-plans" preventScrollReset className="public-action public-action-primary">
              View plans<WorkspaceIcon name="arrow" className="size-4 -rotate-90" />
            </Link>
            <Button variant="secondary" to={publicPaths.contact}>Contact sales</Button>
          </div>
        </section>
      </div>

      <Modal open={reset} title="Reset subscription configuration?" onClose={() => setReset(false)}>
        <p className="text-sm">This clears your add-ons and returns to the Starter monthly estimate.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setReset(false)}>Keep my configuration</Button>
          <Button onClick={() => { update(emptyConfiguration()); setNotice(''); setReset(false) }}>Reset configuration</Button>
        </div>
      </Modal>
    </LazyMotion>
  )
}
