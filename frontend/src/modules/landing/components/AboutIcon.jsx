const icons = {
  layers: <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />,
  book: <path d="M12 6a7 7 0 0 0-5-2H3v15h4a7 7 0 0 1 5 2 7 7 0 0 1 5-2h4V4h-4a7 7 0 0 0-5 2Zm0 0v15M6 9h3m6 0h3" />,
  target: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </>
  ),
  flag: <path d="M5 21V4m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0" />,
  eye: (
    <>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  bulb: <path d="M9 18h6m-5 3h4M9 15a6 6 0 1 1 6 0v3H9v-3Zm3-9a3 3 0 0 1 3 3" />,
  route: (
    <>
      <circle cx="5" cy="18" r="2" />
      <circle cx="19" cy="6" r="2" />
      <path d="M7 18h9a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h9" />
    </>
  ),
  diamond: <path d="M7 4h10l4 5-9 11L3 9l4-5ZM3 9h18M8.5 9 12 4l3.5 5L12 20 8.5 9Z" />,
  people: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-9a3 3 0 0 0 0-6m5 15v-2a4 4 0 0 0-3-3.9" />
    </>
  ),
  shield: <path d="M12 3 20 6v5c0 4.5-2.8 7.7-8 10-5.2-2.3-8-5.5-8-10V6l8-3ZM8.5 12l2.5 2.5 4.5-5" />,
  growth: <path d="M3 19h18M5 15l5-5 4 2 5-7m-5 0h5v5" />,
  chip: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <rect x="10" y="10" width="4" height="4" rx="1" />
      <path d="M10 3v3m4-3v3m-4 12v3m4-3v3M3 10h3m-3 4h3m12-4h3m-3 4h3" />
    </>
  ),
  rocket: (
    <>
      <path d="M9 15c0-6.5 5-11 11-11 0 6-4.5 11-11 11Zm0 0-3-3 3-3h2m-2 6 3 3 3-3v-2m-7 3c-2 0-3 1-3 3 2 0 3-1 3-3Z" />
      <circle cx="15" cy="9" r="1" />
    </>
  ),
  checklist: <path d="m3 7 1.5 1.5L7 6m3 1.5h11M3 12l1.5 1.5L7 11m3 1.5h11M3 17l1.5 1.5L7 16m3 1.5h11" />,
  connection: <path d="m9 15 6-6m-5-1 3-3a4.2 4.2 0 0 1 6 6l-3 3m-2 2-3 3a4.2 4.2 0 0 1-6-6l3-3" />,
  insights: <path d="M4 4v16h16M8 16v-3m4 3V8m4 8v-6m4 6V6" />,
  refresh: <path d="M20 10a8 8 0 0 0-13-4L4 9m0-5v5h5m-5 5a8 8 0 0 0 13 4l3-3m0 5v-5h-5" />,
  award: (
    <>
      <circle cx="12" cy="9" r="5" />
      <path d="m8.5 12.5-3 7.5 4-1 2.5 2V14m3.5-1.5 3 7.5-4-1-2.5 2" />
    </>
  ),
  access: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 7.5-2M12 15v2" />
    </>
  ),
}

export default function AboutIcon({ icon }) {
  return (
    <span aria-hidden="true" className="public-inset grid size-9 shrink-0 place-items-center rounded-control text-heading sm:size-11">
      <svg className="size-5 sm:size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
        {icons[icon]}
      </svg>
    </span>
  )
}
