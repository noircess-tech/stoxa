import {
  isDirectWorkspacePreview, isSitePreview, onboardingPreviewBase, previewHubPath, sitePreviewBase, workspacePreviewUrl,
} from './previewConfig.js'

const options = [
  {
    title: 'Public website',
    description: 'Browse the landing page, pricing, contact, and sample sign-in.',
    action: 'Open public website',
    href: sitePreviewBase,
  },
  {
    title: 'Organisation onboarding',
    description: 'Walk through account creation, verification, simulated checkout, and activation.',
    action: 'Start sample onboarding',
    href: onboardingPreviewBase,
  },
  {
    title: 'Organisation workspace',
    description: 'Explore the dock, available apps, and customisation in an activated Growth workspace.',
    action: 'Open sample workspace',
    href: workspacePreviewUrl,
  },
]

export default function WebPreview({ hub = false }) {
  if (!hub) {
    const current = isDirectWorkspacePreview ? 'Workspace' : isSitePreview ? 'Website' : 'Onboarding'
    return (
      <aside aria-label="Web preview controls" className="border-b border-accent/30 bg-canvas text-body">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-5 gap-y-1 px-4 py-2 sm:px-7">
          <p className="text-sm"><strong className="text-heading">Local web preview</strong> · {current} · Sample data</p>
          <nav aria-label="Preview options" className="flex flex-wrap gap-x-5">
            <a href={previewHubPath} className="text-action inline-flex min-h-11 items-center text-sm">Preview menu</a>
            <a href={import.meta.env.BASE_URL} className="text-action inline-flex min-h-11 items-center text-sm">Exit preview</a>
          </nav>
        </div>
      </aside>
    )
  }

  return (
    <main className="public-background grid min-h-dvh content-center px-4 py-12 sm:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <span className="public-logo-plate">
          <img src={import.meta.env.BASE_URL + 'logo.svg'} alt="STOXA" width={128} height={37} className="w-28" />
        </span>
        <h1 className="section-heading mt-5">STOXA web preview</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base">
          Choose a starting point. Forms, sign-in, and payments use local sample data.
        </p>
        <ul className="mt-8 grid gap-3 md:grid-cols-3">
          {options.map(({ title, description, action, href }) => (
            <li key={title} className="public-glass flex flex-col items-start gap-3 rounded-card p-5 sm:p-6">
              <h2 className="text-xl font-bold tracking-tight text-heading">{title}</h2>
              <p className="mb-2 flex-1 text-sm leading-relaxed">{description}</p>
              <a href={href} className="public-action public-action-secondary self-stretch">{action}</a>
            </li>
          ))}
        </ul>
        <a href={import.meta.env.BASE_URL} className="text-action mt-5 inline-flex min-h-11 items-center text-sm">Exit preview</a>
      </div>
    </main>
  )
}
