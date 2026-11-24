import { Link } from 'react-router-dom'
import { publicPaths } from '../../../constants/routePaths.js'
import AboutIcon from '../components/AboutIcon.jsx'
import WaitlistForm from '../components/WaitlistForm.jsx'
import { approach, commitments, philosophy, values } from '../data/about.js'

const panel = 'public-glass rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)] sm:rounded-panel'
const eyebrow = 'text-xs font-bold tracking-[0.14em] text-body uppercase'
const sectionTitle = 'text-[clamp(1.55rem,3.1vw,2.65rem)] leading-tight font-bold tracking-tight text-balance text-heading'
const paragraph = 'mt-3 max-w-[64ch] leading-relaxed text-body/90'

function AboutHeading({ id, label, icon, children }) {
  return (
    <div className="flex items-start gap-3 sm:gap-4">
      <AboutIcon icon={icon} />
      <div className="min-w-0">
        {label && <p className={'mb-2 ' + eyebrow}>{label}</p>}
        <h2 id={id} className={sectionTitle}>{children}</h2>
      </div>
    </div>
  )
}

export default function AboutPage() {
  return (
    <>
      <header className={panel} aria-labelledby="about-title">
        <div className="mb-3 flex items-center gap-3">
          <AboutIcon icon="layers" />
          <p className={eyebrow}>About STOXA</p>
        </div>
        <h1 id="about-title" tabIndex={-1} className="section-heading max-w-[19ch]">Redefining How Businesses Operate.</h1>
        <p className={paragraph}>
          STOXA is built on a simple belief. Managing a business should be as straightforward as growing one.
          We are creating a connected enterprise ecosystem that simplifies operations, empowers teams and gives
          businesses greater control over their future.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="public-action public-action-primary" to={publicPaths.features}>Explore STOXA</Link>
          <Link className="public-action public-action-secondary" to={publicPaths.about + '#vision'}>Our Vision</Link>
        </div>
      </header>

      <div className="section-spacing grid gap-4 lg:grid-cols-2">
        <section className={panel} aria-labelledby="story-title">
          <AboutHeading id="story-title" label="Our Story" icon="book">Born from Complexity. Built for Clarity.</AboutHeading>
          <p className={paragraph}>
            Growing businesses often reach a point where the tools that once helped them get started begin to slow
            them down. Sales, stock and purchases live in separate systems. Teams enter the same information twice,
            and answering a simple question can mean chasing updates across departments.
          </p>
          <p className={paragraph}>
            STOXA grew from the idea that enterprise software should fit around the way people work. We started
            with the handoffs between teams, where shared information and clearer processes can make the most difference.
          </p>
        </section>
        <section className={panel} aria-labelledby="purpose-title">
          <AboutHeading id="purpose-title" label="Our Purpose" icon="target">Making Business Complexity Manageable.</AboutHeading>
          <p className={paragraph}>
            STOXA exists to remove operational barriers that keep businesses from reaching their full potential.
            When teams spend less time reconciling records and waiting for answers, they have more time to serve
            customers, develop their people and create value.
          </p>
        </section>
      </div>

      <div className="section-spacing grid gap-4 md:grid-cols-2">
        <section className="public-raised rounded-card p-5 sm:p-8" aria-labelledby="mission-title">
          <AboutHeading id="mission-title" icon="flag">Our Mission</AboutHeading>
          <p className={paragraph}>To empower businesses with intelligent, connected and accessible technology that simplifies operations and enables sustainable growth.</p>
        </section>
        <section id="vision" tabIndex={-1} className="public-raised scroll-mt-6 rounded-card p-5 sm:p-8" aria-labelledby="vision-title">
          <AboutHeading id="vision-title" icon="eye">Our Vision</AboutHeading>
          <p className={paragraph}>To redefine the enterprise software experience and shape a future where businesses operate with clarity, confidence and limitless potential.</p>
        </section>
      </div>

      <section className={'section-spacing ' + panel} aria-labelledby="philosophy-title">
        <AboutHeading id="philosophy-title" label="Our Philosophy" icon="bulb">Enterprise Power. Without Enterprise Complexity.</AboutHeading>
        <dl className="mt-6 grid gap-3 sm:grid-cols-2">
          {philosophy.map(([title, description, icon]) => (
            <div key={title} className="public-inset rounded-card p-4 sm:p-5">
              <dt className="flex items-center gap-3 font-bold text-heading"><AboutIcon icon={icon} />{title}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-body">{description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={'section-spacing ' + panel} aria-labelledby="approach-title">
        <AboutHeading id="approach-title" label="What Makes Us Different" icon="route">A Different Approach to Enterprise Software.</AboutHeading>
        <p className={paragraph}>These priorities guide how we are building STOXA.</p>
        <div className="mt-6 overflow-hidden rounded-card border border-accent/30">
          <table className="w-full table-fixed text-left text-sm sm:text-base" aria-labelledby="approach-title">
            <thead className="bg-panel text-heading">
              <tr>
                <th scope="col" className="px-3 py-3 sm:px-5">Traditional challenges</th>
                <th scope="col" className="px-3 py-3 sm:px-5">The STOXA approach</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-accent/20 bg-surface/50">
              {approach.map(([challenge, response]) => (
                <tr key={challenge}>
                  <td className="px-3 py-3 wrap-break-word sm:px-5">{challenge}</td>
                  <td className="px-3 py-3 font-medium wrap-break-word text-heading sm:px-5">{response}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section-spacing" aria-labelledby="values-title">
        <AboutHeading id="values-title" icon="diamond">Our Core Values</AboutHeading>
        <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {values.map(([title, description, icon]) => (
            <div key={title} className="public-raised rounded-card p-5">
              <dt className="flex items-center gap-3 font-bold text-heading"><AboutIcon icon={icon} />{title}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-body">{description}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="section-spacing grid gap-4 lg:grid-cols-2">
        <section className={panel} aria-labelledby="audience-title">
          <AboutHeading id="audience-title" label="Who We Are Building For" icon="people">Built for Businesses That Want to Move Forward.</AboutHeading>
          <p className={paragraph}>
            We are building for emerging businesses putting their first processes in place, organisations
            coordinating across new locations, and established enterprises whose teams need a clearer view of
            daily operations. They share an ambition to grow while keeping work manageable for the people doing it.
          </p>
        </section>
        <section className={panel} aria-labelledby="commitment-title">
          <AboutHeading id="commitment-title" label="Our Commitment" icon="shield">Your Business. Your Growth. Our Commitment.</AboutHeading>
          <ul className="mt-4 grid list-disc gap-2 pl-5 leading-relaxed text-body/90 marker:text-accent">
            {commitments.map(commitment => <li key={commitment}>{commitment}</li>)}
          </ul>
        </section>
      </div>

      <section className={'section-spacing ' + panel} aria-labelledby="future-title">
        <AboutHeading id="future-title" label="The Future We Envision" icon="growth">Beyond Software. Towards a Connected Business Future.</AboutHeading>
        <p className={paragraph}>
          We envision an intelligent enterprise ecosystem where information moves with the work, from a decision
          to the teams carrying it out. Over time, shared operational insight can help businesses see opportunities
          sooner, make better decisions and grow with confidence.
        </p>
      </section>

      <section className={'section-spacing ' + panel} aria-labelledby="noircess-title">
        <AboutHeading id="noircess-title" icon="chip">Built with Purpose. Powered by NOIRCESS.</AboutHeading>
        <p className={paragraph}>
          NOIRCESS is the technology brand behind STOXA. Its work on the platform reflects a commitment to using
          technology and innovation to improve the way businesses operate.
        </p>
        <a className="public-action public-action-secondary mt-5" href="https://noircess.vercel.app/">
          Discover NOIRCESS
          <svg aria-hidden="true" className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M13 5h6v6m0-6-9 9m6-1v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h5" />
          </svg>
        </a>
      </section>

      <section className={'section-spacing ' + panel} aria-labelledby="about-cta-title">
        <AboutHeading id="about-cta-title" icon="rocket">The Future of Business Starts with a Better Way to Operate.</AboutHeading>
        <p className={paragraph}>Be part of a new approach to enterprise technology, designed around the way businesses work, grow and evolve.</p>
        <div className="mt-6 grid justify-items-start gap-4">
          <WaitlistForm />
          <Link className="public-action public-action-secondary" to={publicPaths.contact}>Contact Us</Link>
        </div>
      </section>
    </>
  )
}
