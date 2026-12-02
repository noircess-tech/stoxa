import { domAnimation, LazyMotion, m, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import WorkspaceIcon from '../../workspace/components/WorkspaceIcon.jsx'
import LandingTabList from './LandingTabList.jsx'

const layers = [
  { id: 'organisation', label: 'Organization', icon: 'organisation', headline: 'Structure your business your way.',
    description: 'The platform is designed to reflect head offices, branches, custom departments, and teams. Each part works within its assigned responsibilities.',
    nodes: ['Head office', 'Branches', 'Departments', 'Teams'] },
  { id: 'workspace', label: 'Workspace', icon: 'home', headline: 'A workspace unique to every employee.',
    description: 'The workspace starts with the organisation’s subscribed applications. Its design also accounts for an employee’s role, branch, department, permissions, and preferences.',
    nodes: ['Applications', 'Spaces', 'Roles', 'Preferences'] },
  { id: 'connectivity', label: 'Connectivity', icon: 'apps', headline: 'Break down operational barriers.',
    description: 'Business applications are designed to share relevant information so purchasing, stock, fulfilment, and sales can stay coordinated within authorised boundaries.',
    nodes: ['Procurement', 'Inventory', 'Sales', 'Logistics'] },
  { id: 'automation', label: 'Automation', icon: 'flow', headline: 'Make processes work together.',
    description: 'The workflow model connects responsibilities to approvals and defines the triggers and actions that move a process forward.',
    nodes: ['Triggers', 'Responsibilities', 'Approvals', 'Actions'] },
  { id: 'intelligence', label: 'Intelligence', icon: 'insight', headline: 'See your business as a whole.',
    description: 'Connected records can inform analytics and reporting so authorised teams can review operations across applications.',
    nodes: ['Operational records', 'Reporting', 'Analytics'] },
  { id: 'control', label: 'Control', icon: 'lock', headline: 'The right access. The right people.',
    description: 'Identity, membership, permissions, and subscription entitlements define which operations a person should be able to access.',
    nodes: ['Identity', 'Permissions', 'Entitlements', 'Security'] },
]

export default function PlatformArchitecture() {
  const [active, setActive] = useState(layers[0].id)
  const reduced = useReducedMotion()
  const layer = layers.find(item => item.id === active)

  return (
    <section id="architecture" tabIndex={-1} aria-labelledby="architecture-title" className="min-w-0 scroll-mt-8 outline-none">
      <h2 id="architecture-title" className="section-heading">Built around your business.</h2>
      <p className="mt-3 max-w-xl leading-relaxed">Explore the design behind the STOXA platform.</p>
      <div className="mt-5 border-b border-accent/20">
        <LandingTabList id="capability" label="Platform architecture" tabs={layers} activeId={active} onChange={setActive} underline />
      </div>
      <LazyMotion features={domAnimation}>
        <div role="tabpanel" id="capability-panel" aria-labelledby={'capability-' + active} tabIndex={0}
          className="mt-5 grid items-center gap-7 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
          <div aria-hidden="true" className="relative isolate min-h-[18rem] rounded-panel bg-panel/25 p-5 sm:min-h-[22rem]">
            <div className="absolute inset-x-1/2 top-7 bottom-7 border-l border-dashed border-accent/35" />
            <div className="mx-auto flex h-full max-w-md flex-col gap-2 py-1 [perspective:38rem] sm:gap-3">
              {layers.map(({ id, label, icon }) => (
                <m.div key={id} initial={false} animate={{ scale: id === active && !reduced ? 1.045 : 1 }}
                  transition={{ duration: reduced ? 0 : 0.2 }}
                  className="origin-center">
                  <div className={`flex min-h-9 items-center gap-3 rounded-control border px-4 text-sm
                    [transform:rotateX(20deg)_skewX(-13deg)] sm:min-h-11
                    ${id === active ? 'border-accent/85 bg-panel/90 text-heading shadow-[0_5px_24px_-14px_var(--color-accent)]'
                      : 'border-accent/20 bg-surface/85 text-body'}`}>
                    <WorkspaceIcon name={icon} className="size-4 shrink-0 text-accent" />
                    <span>{label}</span>
                    <span className="ml-auto h-px w-1/4 bg-accent/35" />
                  </div>
                </m.div>
              ))}
            </div>
          </div>
          <m.div key={active} initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.2 }}>
            <h3 className="max-w-[26ch] text-2xl font-semibold tracking-tight text-heading sm:text-3xl">{layer.headline}</h3>
            <p className="mt-3 max-w-lg leading-relaxed">{layer.description}</p>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm font-medium text-heading" aria-label="Related components">
              {layer.nodes.map(node => <li key={node} className="border-b border-accent/30 pb-1">{node}</li>)}
            </ul>
          </m.div>
        </div>
      </LazyMotion>
    </section>
  )
}
