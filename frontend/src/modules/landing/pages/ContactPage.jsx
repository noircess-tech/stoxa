import Button from '../../../components/ui/Button.jsx'
import { publicPaths } from '../../../constants/routePaths.js'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'
import ContactForm from '../components/ContactForm.jsx'
import ContactIcon from '../components/ContactIcon.jsx'
import FAQSection from '../components/FAQSection.jsx'

const configuredEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim()
const contactEmail = /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(configuredEmail ?? '')
  ? configuredEmail
  : 'info@stoxa.com'
const emailLink = 'mailto:' + encodeURIComponent(contactEmail).replace('%40', '@')

const phone = { display: '0718 724 111', international: '+254718724111' }
const socialHandle = 'stoxa.app'
const configuredXHandle = import.meta.env.VITE_CONTACT_X_HANDLE?.trim().replace(/^@/, '')
const xHandle = /^[A-Za-z0-9_]{1,15}$/.test(configuredXHandle ?? '') ? configuredXHandle : 'stoxa_app'

const contactGroups = [
  {
    id: 'direct-contact',
    heading: 'Direct contact',
    channels: [
      {
        label: 'Email',
        icon: 'email',
        detail: contactEmail,
        href: emailLink,
      },
      { label: 'Phone', icon: 'phone', detail: phone.display, href: `tel:${phone.international}` },
      { label: 'WhatsApp', icon: 'whatsapp', detail: phone.display, href: `https://wa.me/${phone.international.slice(1)}` },
    ],
  },
  {
    id: 'social-media',
    heading: 'Social media',
    channels: [
      { label: 'Instagram', icon: 'instagram', detail: `@${socialHandle}`, href: `https://www.instagram.com/${socialHandle}/` },
      { label: 'TikTok', icon: 'tiktok', detail: `@${socialHandle}`, href: `https://www.tiktok.com/@${socialHandle}` },
      { label: 'X', icon: 'x', detail: `@${xHandle}`, href: `https://x.com/${xHandle}` },
    ],
  },
]

const channelLayout = 'flex min-w-0 items-center gap-3 rounded-control px-3 py-2.5'

function ContactChannel({ label, icon, detail, href }) {
  const isExternal = href.startsWith('https://')

  return (
    <a
      className={`${channelLayout} public-raised hover:border-accent`}
      href={href}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noreferrer' : undefined}
    >
      <ContactIcon icon={icon} />
      <span className="min-w-0">
        <span className="block font-semibold text-heading">{label}</span>
        <span className="block text-sm leading-relaxed wrap-break-word text-body">{detail}</span>
      </span>
    </a>
  )
}

export default function ContactPage() {
  const { publicCatalogue, publicCatalogueLoading } = useSubscriptionConfiguration()

  return (
    <>
      <section
        className="public-glass mx-auto max-w-6xl rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)] sm:rounded-panel"
        aria-labelledby="contact-title"
      >
        <h1 tabIndex={-1} id="contact-title" className="section-heading outline-none">Contact STOXA</h1>
        <p className="mt-3 max-w-[56ch] leading-relaxed text-body/90">
          Get in touch about subscription plans, organisation registration, or the modules your team needs.
        </p>

        <div className="mt-6 grid items-start gap-4 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,0.58fr)]">
          <ContactForm />
          <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {contactGroups.map(({ id, heading: groupHeading, channels }) => (
              <section key={id} aria-labelledby={id} className="public-inset min-w-0 rounded-card p-4 sm:p-5">
                <h2 id={id} className="text-lg font-bold text-heading">{groupHeading}</h2>
                <ul className="mt-3 grid gap-2">
                  {channels.map(channel => (
                    <li key={channel.label}><ContactChannel {...channel} /></li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>

        <section aria-labelledby="demo-title" className="public-inset mt-5 rounded-card p-4 sm:p-5">
          <h2 id="demo-title" className="text-lg font-bold text-heading">Explore the STOXA workspace</h2>
          <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-body/90">
            Try the workspace with a sample organisation and explore how different teams use it.
          </p>
          <Button variant="secondary" className="mt-4" to={publicPaths.demo}>View Demo</Button>
        </section>
      </section>
      <FAQSection catalogue={publicCatalogueLoading ? null : publicCatalogue} />
    </>
  )
}
