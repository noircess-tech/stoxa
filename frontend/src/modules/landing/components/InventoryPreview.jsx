const kpis = [
  { label: 'Total SKUs', value: '1,420' },
  { label: 'In Stock', value: '18,640' },
  { label: 'Low Stock', value: '14', tone: 'warn' },
  { label: 'Out of Stock', value: '3', tone: 'alert' },
]

const stockLevels = [
  { name: 'Arabica Coffee 1kg', qty: '240 units', status: 'In Stock', pct: '82%' },
  { name: 'Packaging Boxes (M)', qty: '520 units', status: 'In Stock', pct: '90%' },
  { name: 'Thermal Paper Rolls', qty: '18 units', status: 'Low Stock', pct: '24%', low: true },
]

const replenishList = [
  { name: 'Thermal Paper Rolls', remaining: '18 left' },
  { name: 'Barcode Labels (A4)', remaining: '4 left' },
  { name: 'Receipt Ribbons', remaining: '0 left' },
]

const navItems = ['Home', 'Inventory', 'Movements', 'Suppliers', 'Settings']

export default function InventoryPreview() {
  return (
    <div
      aria-hidden="true"
      className="public-glass mx-auto mt-10 max-w-4xl overflow-hidden rounded-panel text-left shadow-[0_24px_70px_-30px_rgba(201,182,244,0.16)] sm:mt-12"
    >
      <div className="flex items-center justify-between border-b border-accent/15 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-body/25" />
          <span className="size-2.5 rounded-full bg-body/25" />
          <span className="size-2.5 rounded-full bg-body/25" />
        </div>
        <span className="text-[0.7rem] font-medium text-body/80">workspace.stoxa.app · Inventory</span>
        <span className="w-8" />
      </div>

      <div className="grid sm:grid-cols-[11.5rem_1fr]">
        <aside className="hidden border-r border-accent/15 bg-canvas/55 p-3.5 sm:block">
          <p className="px-2 text-xs font-semibold tracking-wider text-heading/90 uppercase">Workspace</p>
          <ul className="mt-3 space-y-1">
            {navItems.map(item => (
              <li
                key={item}
                className={
                  item === 'Inventory'
                    ? 'rounded-lg bg-accent/12 px-2.5 py-1.5 text-xs font-semibold text-accent'
                    : 'px-2.5 py-1.5 text-xs text-body/80'
                }
              >
                {item}
              </li>
            ))}
          </ul>
        </aside>

        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-heading">Inventory</p>
              <p className="text-xs text-body">Stock overview · Main Branch</p>
            </div>
            <span className="inline-flex items-center rounded-lg bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent">
              + Add item
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {kpis.map(({ label, value, tone }) => (
              <div key={label} className="rounded-xl border border-accent/15 bg-canvas/65 p-3">
                <p className="text-[0.7rem] text-body">{label}</p>
                <p
                  className={
                    'mt-1 text-lg font-bold tabular-nums ' +
                    (tone === 'warn' ? 'text-accent' : tone === 'alert' ? 'text-[#f5a5b8]' : 'text-heading')
                  }
                >
                  {value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
            <div className="rounded-xl border border-accent/15 bg-canvas/65 p-3.5">
              <p className="text-xs font-semibold text-heading">Stock levels</p>
              <ul className="mt-3 space-y-3">
                {stockLevels.map(({ name, qty, status, pct, low }) => (
                  <li key={name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-heading">{name}</span>
                      <span className={low ? 'shrink-0 text-accent' : 'shrink-0 text-body'}>
                        {qty} · {status}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-raised">
                      <div
                        className={low ? 'h-full rounded-full bg-accent/55' : 'h-full rounded-full bg-accent'}
                        style={{ width: pct }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-accent/15 bg-canvas/65 p-3.5">
              <p className="text-xs font-semibold text-heading">Needs replenishing</p>
              <ul className="mt-3 space-y-2.5">
                {replenishList.map(({ name, remaining }) => (
                  <li key={name} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-heading">{name}</p>
                      <p className="text-[0.7rem] text-body">{remaining}</p>
                    </div>
                    <span className="shrink-0 rounded-md border border-accent/25 bg-accent/10 px-2 py-0.5 text-[0.7rem] font-semibold text-accent">
                      Reorder
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
