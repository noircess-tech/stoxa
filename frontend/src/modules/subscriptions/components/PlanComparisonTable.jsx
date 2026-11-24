const enterpriseOptions = [
  ['White-label options', 'Included'],
  ['Advanced customisation', 'Included'],
  ['Custom integrations', 'Optional'],
]

export default function PlanComparisonTable({ plans, moduleNames }) {
  const features = [
    ['Included users', plans.map(plan => plan.includedUsers)],
    ['Included modules', plans.map(plan => plan.modules.length)],
    ['Web and mobile access', plans.map(() => 'Included')],
    ['Support', plans.map(plan => plan.support)],
    ...enterpriseOptions.map(([label, availability]) => [
      label,
      plans.map(plan => plan.code === 'ENTERPRISE' ? availability : null),
    ]),
  ]
  const moduleRows = moduleNames.map(name => [
    name,
    plans.map(plan => plan.modules.includes(name) ? 'Included' : null),
  ])

  return (
    <div className="public-inset relative overflow-x-auto rounded-card focus-visible:outline-2 focus-visible:outline-offset-4
      focus-visible:outline-accent" tabIndex={0} role="region" aria-label="Subscription plan comparison">
      <table className="w-full min-w-[38rem] border-collapse text-sm">
        <caption className="sr-only">STOXA plan features and module access</caption>
        <thead className="bg-panel text-heading">
          <tr>
            <th scope="col" className="px-4 py-3 text-left">Plan inclusion</th>
            {plans.map(plan => <th key={plan.code} scope="col" className="px-3 py-3 text-center">{plan.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {[...features, ...moduleRows].map(([label, values]) => (
            <tr key={label} className="border-t border-accent/25">
              <th scope="row" className="px-4 py-2.5 text-left font-semibold text-heading">{label}</th>
              {values.map((value, index) => (
                <td key={plans[index].code} className="px-3 py-2.5 text-center text-body">
                  {value === null ? <><span aria-hidden="true">–</span><span className="sr-only">Unavailable</span></> : value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
