import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { commonAnnualDiscount } from '../../subscriptions/services/subscriptionPricingService.js'
import { trialMonths, trialVerificationAmountMinor } from '../../subscriptions/services/subscriptionLifecycle.js'

const list = new Intl.ListFormat('en-KE')

export function getFaqGroups(catalogue) {
  const plans = catalogue?.plans ?? []
  const moduleNames = new Map(catalogue?.modules.map(module => [module.code, module.name]))
  const sharedModules = plans[0]?.moduleCodes.filter(code => plans.every(plan => plan.moduleCodes.includes(code))) ?? []
  const included = list.format(sharedModules.map(code => moduleNames.get(code) ?? code))
  const planInclusions = plans.map(plan =>
    plan.name + ' includes ' + plan.moduleCodes.length + ' modules and ' + plan.capacity.users + ' users').join('. ')
  const discount = commonAnnualDiscount(plans)
  const annual = discount ? ' Annual base plans save ' + discount + '%.' : ''
  const trialCharge = catalogue?.trialVerificationAmountMinor === trialVerificationAmountMinor
    ? ' Current terms include a ' + formatKes(trialVerificationAmountMinor) + ' payment-method verification charge.' : ''

  return [
    {
      id: 'product-modules', title: 'Product and modules', entries: [
        ['about-stoxa', 'What is STOXA?', 'STOXA brings sales, stock, purchasing, and other business operations into one workspace. Your plan and the release schedule determine which modules you can use.'],
        ['common-modules', 'What is included in every plan?', included
          ? 'Every plan lists ' + included + ' as included modules. Module availability follows the release schedule.'
          : 'Review the included modules listed for each plan on Pricing.'],
        ['module-release', 'Are all Business Modules immediately available?', 'Module availability follows STOXA’s release schedule. Check what is available before confirming a subscription.'],
        ['module-functionality', 'Do Module Add-ons provide complete functionality?', 'When a module is released and available to purchase, it provides the same released functionality as the module included in a plan.'],
        ['pos-register', 'What is a POS register?', 'A POS register is an independent checkout station for retail transactions. Physical hardware is separate.'],
        ['web-and-mobile', 'Can I use STOXA on web and mobile?', 'You can use the STOXA web workspace. Ask us about Android and iOS availability for your organisation.'],
      ],
    },
    {
      id: 'plans-billing', title: 'Plans and billing', entries: [
        ['plans', 'What plans are available?', (planInclusions ? planInclusions + '. ' : '') +
          'Pricing lists the cost per organisation for the selected billing cycle.'],
        ['billing', 'How does billing work?', 'Choose monthly or annual billing for your organisation.' + annual + ' Review the full amount for the billing period before you pay.'],
        ['addons', 'Can I customise my plan or add more users?', 'When add-ons are available, Pricing shows the modules and capacity your plan can add. You can add user capacity there when eligible. Adding warehouses requires access to the Warehouse module.'],
        ['plan-changes', 'Can I change my subscription or remove an add-on?', 'Check the actions available in your Subscription application. A revised quote should set out the price, when it takes effect, and any changes to access or capacity. Business records remain subject to the applicable retention policy.'],
        ['upgrade', 'Will I be charged twice for a module when upgrading?', 'When the new plan already includes a module, the revised quote should remove its separate recurring add-on charge. Review the itemised quote before confirming.'],
        ['enterprise-trial', 'How does the Enterprise trial work?', 'When the offer is available, eligible organisations can use the Enterprise trial for ' + trialMonths + ' calendar ' + (trialMonths === 1 ? 'month' : 'months') + '.' + trialCharge + ' The offer and checkout show the terms that apply to your organisation.'],
        ['trial-renewal', 'Will I be charged after my trial?', 'Card renewal can be automatic only when you authorise it and a reusable card authorisation is available. Other payment methods require a new payment at renewal. Check the renewal date, amount, and cancellation terms when confirming the trial.'],
        ['methods', 'What payment methods are accepted?', 'Checkout supports debit or credit card, M-PESA, M-PESA Till, and PesaLink for paid plans and eligible Enterprise trials. Availability depends on the payment amount and enabled merchant channels; checkout shows the options available for your quote.'],
        ['payment-retry', 'What happens if my payment fails?', 'Your organisation registration is saved. Return to checkout or check your payment status to see when you can retry.'],
      ],
    },
    {
      id: 'account-setup', title: 'Account setup', entries: [
        ['get-started', 'How do I get started?', 'Choose Get Started, create an account, and verify your email. Register your organisation, choose a plan and billing cycle, and review your setup before checkout.'],
        ['organisation-registration', 'What do I need to register my organisation?', 'Prepare your organisation name, type, industry, country, business contact details, and address. Enter registration and tax numbers where applicable. You can register without uploading supporting documents.'],
        ['workspace-access', 'When can I access my workspace?', 'STOXA prepares your workspace once payment or eligible trial verification is confirmed. You can track activation through onboarding.'],
      ],
    },
  ]
}
