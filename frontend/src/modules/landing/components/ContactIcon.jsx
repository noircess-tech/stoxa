const icons = {
  email: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  phone: <path d="M7 3H5a2 2 0 0 0-2 2 16 16 0 0 0 16 16 2 2 0 0 0 2-2v-2l-5-2-2 2a12 12 0 0 1-7-7l2-2-2-5Z" />,
  whatsapp: (
    <>
      <path d="M8 19.5 3 21l1.5-5A9 9 0 1 1 8 19.5Z" />
      <path d="m9 7 1.2 2.4-1 1a8 8 0 0 0 4.4 4.3l1-1L17 15c-.2 1.4-1.3 2-2.6 1.6a11 11 0 0 1-7-7C7 8.3 7.7 7.2 9 7Z" />
    </>
  ),
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  tiktok: <path fill="currentColor" stroke="none" d="M13.5 2H17c.2 2.8 1.7 4.5 4 4.8v3.4a9 9 0 0 1-4-1.4v6.5a6.7 6.7 0 1 1-6.7-6.7h1v3.5h-1a3.2 3.2 0 1 0 3.2 3.2V2Z" />,
  x: <path fill="currentColor" stroke="none" d="M17.3 3h3.1l-6.8 7.8L21.6 21h-6.2l-4.9-6.4L4.9 21H1.8l7.3-8.4L1.5 3h6.4l4.4 5.8L17.3 3Zm-1.1 16.2h1.7L7 4.7H5.2l11 14.5Z" />,
}

export default function ContactIcon({ icon }) {
  return (
    <span className="public-inset grid size-10 shrink-0 place-items-center rounded-control text-heading" aria-hidden="true">
      <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
        strokeLinecap="round" strokeLinejoin="round">
        {icons[icon]}
      </svg>
    </span>
  )
}
