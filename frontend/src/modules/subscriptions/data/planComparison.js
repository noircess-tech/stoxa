import {
  BadgeCheck, ChartNoAxesCombined, Cloud, Headphones, LayoutGrid, LockKeyhole,
  Palette, PanelsTopLeft, Plus, Receipt, Settings, ShieldCheck, SlidersHorizontal,
  Sparkles, Users, Workflow,
} from 'lucide-react'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { modules as publishedModules } from '../../landing/data/modules.js'
import { businessModulePresentation, capacityItems, includedCapacity } from './planPresentation.js'
import { configurableCapacityKeys } from './subscriptionConfiguration.js'

const capacityDescriptions = {
  users: 'The number of active users included for one organisation.',
  branches: 'The number of business locations included for one organisation.',
  registers: 'The number of digital POS checkout stations included. Physical hardware is separate.',
}

const platformCapabilities = [
  ['Organisation', PanelsTopLeft, 'included', 'View and manage the registered organisation in your workspace.'],
  ['Account', Users, 'included', 'Manage your profile and signed-in devices.'],
  ['Settings', Settings, 'included'],
  ['Subscription', Receipt, 'included', 'View your subscription and billing details.'],
  ['Applications', LayoutGrid, 'included', 'Browse applications in your organisation workspace.'],
  ['Identity and access', LockKeyhole, 'included'],
  ['Tenant data isolation', ShieldCheck, 'included', 'Each organisation has its own data boundary.'],
  ['Session management', LockKeyhole, 'included'],
  ['Flow', Workflow, null, 'Define the steps, owners, and outcomes of a repeatable business process.'],
  ['Spaces', PanelsTopLeft, null, 'Give teams a shared place to work and organise their resources.'],
  ['Insights', ChartNoAxesCombined, null, 'Review business performance using reports and metrics from your modules.'],
  ['Multifactor authentication', ShieldCheck, null],
]
const supportCapabilities = [
  ['Secure cloud infrastructure', Cloud, 'included'],
  ['Data protection', ShieldCheck, 'included'],
  ['Software updates', BadgeCheck, 'included'],
  ['Backup and recovery', Cloud, null],
  ['Support application', Headphones, null],
  ['System service status', BadgeCheck, null],
]
const publishedEnterpriseOptions = [
  ['White-label options', Palette, 'included'],
  ['Advanced customisation', SlidersHorizontal, 'included'],
  ['Custom integrations', Workflow, 'Optional'],
]

function capabilityRows(capabilities) {
  return capabilities.map(([label, Icon, value, description]) => ({
    id: label, label, Icon, description, valueFor: () => value,
  }))
}

function moduleRows(catalogue) {
  const modules = catalogue?.modules ?? Object.entries(businessModulePresentation).map(([code, [name]]) => ({ code, name }))

  return modules.map(module => {
    const [publishedName, Icon] = businessModulePresentation[module.code]
    const addon = catalogue?.moduleAddons.find(item => item.code === module.code)
    return {
      id: module.code, label: module.name, Icon,
      description: addon?.description ?? publishedModules.find(item => item.name === publishedName)?.description,
      valueFor(plan) {
        if (!catalogue) return plan.modules.includes(publishedName) ? 'included' : null
        if (plan.moduleCodes.includes(module.code)) return 'included'
        return addon?.eligible.includes(plan.code) && (addon.released || catalogue.preorders) ? addon : null
      },
    }
  })
}

export function planComparisonCategories(catalogue, plans) {
  const capacity = capacityItems.filter(({ key }) => plans.some(plan => includedCapacity(plan, key) != null))
    .map(({ key, label, Icon }) => ({
    id: key, label, Icon, description: capacityDescriptions[key],
    valueFor: plan => includedCapacity(plan, key) ?? 'unpublished',
  }))
  const platform = capabilityRows(platformCapabilities)
  if (catalogue?.trialOffer?.enabled === true) {
    const months = catalogue.trialOffer.durationMonths
    const duration = Number.isSafeInteger(months) && months > 0
      ? `${months} calendar ${months === 1 ? 'month' : 'months'}`
      : 'the published trial period'
    const charge = Number.isSafeInteger(catalogue.trialVerificationAmountMinor)
      ? ` A ${formatKes(catalogue.trialVerificationAmountMinor)} payment-method verification charge applies.`
      : ''
    platform.push({
      id: 'enterprise-trial', label: 'Enterprise free trial', Icon: BadgeCheck,
      description: `Eligible organisations can use Enterprise for ${duration}.${charge} Eligibility is confirmed during onboarding.`,
      valueFor: plan => plan.code === 'ENTERPRISE' ? 'Eligibility required' : null,
    })
  }
  if (!catalogue) {
    for (const [label, Icon, value] of publishedEnterpriseOptions) {
      platform.push({ id: label, label, Icon, valueFor: plan => plan.code === 'ENTERPRISE' ? value : null })
    }
  }
  const support = [
    { id: 'support-level', label: 'Support level', Icon: Headphones, valueFor: plan => plan.support ?? 'unpublished' },
    ...capabilityRows(supportCapabilities),
  ]
  const categories = [
    { id: 'capacity', label: 'Capacity', Icon: Users, rows: capacity },
    { id: 'modules', label: 'Business Modules', Icon: LayoutGrid, rows: moduleRows(catalogue) },
    { id: 'platform', label: 'Platform Capabilities', Icon: Sparkles, rows: platform },
    { id: 'support', label: 'Support', Icon: Headphones, rows: support },
  ]
  if (catalogue?.capacityAddons.length) {
    const addons = capacityItems
      .filter(({ key }) => configurableCapacityKeys.includes(key))
      .flatMap(({ key, Icon }) => {
        const addon = catalogue.capacityAddons.find(item => item.key === key)
        return addon ? [{ id: addon.id, label: addon.name, Icon, description: addon.description, valueFor: () => addon }] : []
      })
    categories.push({ id: 'addons', label: 'Capacity Add-ons', Icon: Plus, rows: addons })
  }
  return categories
}
