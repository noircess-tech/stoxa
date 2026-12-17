export default function AdminSetupStepper({ step = 1 }) {
  return (
    <ol className="mb-6 flex flex-wrap gap-3 text-xs font-semibold uppercase tracking-[0.12em] text-body" aria-label="Administrator setup progress">
      {['Verify invitation', 'Create account'].map((label, index) => (
        <li key={label} className={`flex items-center gap-2 ${step === index + 1 ? 'text-accent' : ''}`}
          aria-current={step === index + 1 ? 'step' : undefined}>
          <span className="grid size-7 place-items-center rounded-full border border-accent/35 bg-panel/65 tabular-nums">{index + 1}</span>
          <span>{label}</span>
        </li>
      ))}
    </ol>
  )
}
