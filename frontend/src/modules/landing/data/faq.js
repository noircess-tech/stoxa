import { annualDiscountPercent, previewPlans } from '../../../../../shared/onboarding/plans.mjs'

const planInclusions = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' }).format(
  previewPlans.map(({ name, modules, includedUsers }) =>
    `${name} includes ${modules.length} modules and ${includedUsers} users`),
)

export const faqEntries = [
  {
    id: 'about-stoxa',
    question: 'What is STOXA?',
    answer: 'STOXA brings business operations such as sales, inventory, procurement, finance, and human resources into one workspace. The modules available to your organisation depend on your plan.',
  },
  {
    id: 'get-started',
    question: 'How do I get started?',
    answer: 'Select Get Started in the navbar, create an account, and verify your email. Then register your organisation, choose a plan, select a billing cycle, and complete payment.',
  },
  {
    id: 'organisation-registration',
    question: 'What do I need to register my organisation?',
    answer: 'Prepare your organisation name, type, industry, country, business contact details, and address. Enter registration and tax numbers where applicable. You can complete registration without uploading supporting documents.',
  },
  {
    id: 'plans',
    question: 'What plans are available?',
    answer: `${planInclusions}. Higher plans include the modules from the preceding tiers.`,
  },
  {
    id: 'billing',
    question: 'How does billing work?',
    answer: `Subscriptions are billed per organisation. Choose monthly or annual billing after selecting your plan. Annual billing saves ${annualDiscountPercent}%, and the checkout summary shows the total before payment.`,
  },
  {
    id: 'web-and-mobile',
    question: 'Can I use STOXA on web and mobile?',
    answer: 'All four plans include access to the web application and the Android and iOS mobile apps.',
  },
  {
    id: 'workspace-access',
    question: 'When can I access my workspace?',
    answer: 'STOXA activates your subscription after confirming payment. You can track onboarding progress while your workspace is prepared.',
  },
  {
    id: 'payment-retry',
    question: 'What happens if my payment fails?',
    answer: 'Your organisation registration is saved. You can return to checkout and retry payment from where you left off.',
  },
]
