const paths = {
  home: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
  apps: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
  work: 'M8 6V4h8v2M5 6h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm3 7 2 2 5-5',
  flow: 'M5 3h4v4H5zm10 14h4v4h-4zm0-14h4v4h-4zM7 7v6a6 6 0 0 0 6 6h2m-4-6a6 6 0 0 0 6-6',
  insight: 'M3 3v18h18M8 17v-5m5 5V8m5 9V5',
  spaces: 'm12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5',
  command: 'M9 5a2 2 0 1 0-2 2h10a2 2 0 1 0-2-2v14a2 2 0 1 0 2-2H7a2 2 0 1 0 2 2V5Z',
  search: 'M15.5 15.5 21 21M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  continuity: 'M6 4h12a2 2 0 0 1 2 2v8H4V6a2 2 0 0 1 2-2Zm-2 10-2 4h20l-2-4m-5 4h-6',
  notifications: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-6 13a2 2 0 0 0 2-1h-4a2 2 0 0 0 2 1Z',
  account: 'M4 21v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2m-4-13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  organisation: 'M3 21h18M5 21V5l9-2v18m0-12 5 2v10M8 8h3m-3 4h3m-3 4h3',
  subscription: 'M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Zm-2 4h20M6 14h4',
  settings: 'M4 6h16M4 12h16M4 18h16M9 4v4m6 2v4m-6 2v4',
  plus: 'M12 5v14M5 12h14',
  check: 'm5 12 4 4L19 6',
  star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  lock: 'M6 10h12a1 1 0 0 1 1 1v9H5v-9a1 1 0 0 1 1-1Zm2 0V7a4 4 0 0 1 8 0v3m-4 4v2',
  chevron: 'm6 9 6 6 6-6',
}

export default function WorkspaceIcon({ name, className = 'size-5', filled = false }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? 'currentColor' : 'none'} stroke="currentColor"
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name] ?? paths.apps} />
    </svg>
  )
}
