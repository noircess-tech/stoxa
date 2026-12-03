const icons = {
  register: (
    <>
      <rect x="3" y="13" width="18" height="7" rx="1" />
      <path d="m5 13 1.5-5h11l1.5 5M12 8V5m-3 0h6m-5 11.5h4" />
    </>
  ),
  boxes: (
    <>
      <rect x="8" y="3" width="8" height="8" rx="1" />
      <rect x="3" y="13" width="8" height="8" rx="1" />
      <rect x="13" y="13" width="8" height="8" rx="1" />
      <path d="M12 3v3M7 13v3m10-3v3" />
    </>
  ),
  'sales-chart': (
    <path d="M3 4v16h18M7 15l4-4 4 2 6-7m-5 0h5v5" />
  ),
  tag: (
    <>
      <path d="M20.4 13.4 13 20.8a1 1 0 0 1-1.4 0L3 12.2V4h8.2l9.2 8a1 1 0 0 1 0 1.4Z" />
      <circle cx="7.5" cy="8.5" r="1" />
    </>
  ),
  order: (
    <>
      <rect x="8" y="3" width="8" height="4" rx="1" />
      <path d="M8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2M8 11h8m-7 5 2 2 4-4" />
    </>
  ),
  'contact-card': (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.5" />
      <path d="M6 16v-1a2 2 0 0 1 2-2h1a2 2 0 0 1 2 2v1m3-6h4m-4 4h4" />
    </>
  ),
  wallet: (
    <>
      <path d="M21 9V7a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v2m0 5v2a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V7" />
      <path d="M22 12h-4a2.5 2.5 0 0 0 0 5h4v-5Zm-3.5 2.5h.01" />
    </>
  ),
  warehouse: (
    <path d="M3 21V8l9-5 9 5v13H3Zm4 0V11h10v10M7 14h10M7 17h10" />
  ),
  handshake: (
    <>
      <path d="M3 6h4l2 2m12-2h-4l-2 2h-3l-3 3a1.5 1.5 0 0 0 2.1 2.1l1.9-1.9 5 5a1.4 1.4 0 0 1-2 2l-1-1" />
      <path d="m7 7-3 7 6.6 5.4a1.5 1.5 0 0 0 2.1-2.1l-1.2-1.2m5.5-9 3 7-2 2" />
    </>
  ),
  truck: (
    <>
      <path d="M3 17V6h12v11m0-8h3l3 4v4h-2m-6 0H9m-4 0H3m12 0h1" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
    </>
  ),
  team: (
    <>
      <circle cx="8" cy="8" r="3" />
      <path d="M2 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m2-9a3 3 0 1 0 0-6m6 15v-2a4 4 0 0 0-4-4" />
    </>
  ),
  'project-board': (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18m-9 0v11m-6-7h3m-3 3h3m6-3h3" />
    </>
  ),
}

export function ModuleGlyph({ icon }) {
  return (
    <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[icon]}
    </svg>
  )
}

export default function ModuleIcon({ icon }) {
  return (
    <span className="grid size-10 shrink-0 place-items-center rounded-control border border-accent/20 bg-accent/12 text-accent" aria-hidden="true">
      <ModuleGlyph icon={icon} />
    </span>
  )
}
