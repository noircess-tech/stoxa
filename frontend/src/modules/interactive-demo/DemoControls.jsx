import { Settings2 } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { publicPaths, registrationPaths, withPreferredPlan } from '../../constants/routePaths.js'
import { demoCatalogue, demoDepartments, demoIndustries, demoRoles } from './demoData.js'

const controls = [
  ['industry', 'Industry', demoIndustries.map(({ id, label }) => [id, label])],
  ['role', 'Role', demoRoles.map(({ id, name }) => [id, name])],
  ['department', 'Department', demoDepartments.map(({ id, name }) => [id, name])],
  ['plan', 'Subscription plan', demoCatalogue.plans.map(({ code, name }) => [code, name])],
]

export default function DemoControls({ perspective, onChange, onReset, notice }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const title = useRef(null)
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
  }, [])

  return (
    <aside aria-label="Interactive Demo controls" className="border-b border-(--workspace-divider)">
      <div className="mx-auto max-w-[1440px] px-4 py-2 sm:px-8 lg:px-12 xl:px-16">
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1">
          <p ref={title} tabIndex={-1} className="flex flex-wrap items-center gap-2 text-sm font-semibold text-heading outline-none">
            <span>Interactive Demo</span>
            <span className="rounded-full border border-(--workspace-line) bg-surface px-2 py-0.5 text-[11px] font-medium text-accent">
              Demo Mode
            </span>
            <span className="hidden font-normal text-body sm:inline">
              {demoIndustries.find(item => item.id === perspective.industry).label} · {demoCatalogue.plans.find(plan => plan.code === perspective.plan).name}
            </span>
          </p>
          <div className="flex flex-wrap items-center gap-1">
            <Button variant="ghost" className="px-2.5!" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
              <Settings2 size={17} strokeWidth={1.6} aria-hidden="true" /> Explore as
            </Button>
            <Button variant="ghost" className="px-2.5!" to={publicPaths.home}>Exit demo</Button>
            <Button variant="outline" className="px-3!" to={withPreferredPlan(registrationPaths.account, perspective.plan)}>
              Get Started
            </Button>
          </div>
        </div>
        <div id={id} hidden={!open} className="mt-2 border-t border-(--workspace-divider) pt-3 pb-2">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {controls.map(([key, label, options]) => (
              <div key={key} className="grid min-w-0 gap-1 text-xs font-medium text-body">
                <label htmlFor={`${id}-${key}`}>{label}</label>
                <select id={`${id}-${key}`} value={perspective[key]} onChange={event => onChange(key, event.target.value)}
                  className="min-h-11 w-full min-w-0 rounded-control border border-(--workspace-line) bg-raised px-2 text-sm text-heading focus-visible:outline-2 focus-visible:outline-accent">
                  {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
                </select>
              </div>
            ))}
          </div>
          <Button variant="ghost" className="mt-2 px-2!" onClick={() => setResetOpen(true)}>Reset demo</Button>
        </div>
        <p role="status" className={notice ? 'py-1 text-sm' : 'sr-only'}>{notice}</p>
        <Modal open={resetOpen} title="Reset this demo?" onClose={() => setResetOpen(false)} className="workspace-dialog">
          <p className="text-sm">This restores the sample records, perspective, and workspace preferences.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setResetOpen(false)}>Keep exploring</Button>
            <Button onClick={onReset}>Reset demo</Button>
          </div>
        </Modal>
      </div>
    </aside>
  )
}
