import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { trialVerificationAmountMinor } from '../services/subscriptionLifecycle.js'

export const foundation = [
  ['apps', 'One workspace', 'Access your STOXA apps and organisation settings in one place.'],
  ['lock', 'Account security', 'Shared sign-in and separate data for each organisation. MFA is forthcoming.'],
  ['flow', 'Team collaboration', 'Spaces, approvals and workflow tools become available as they release.'],
  ['insight', 'Reporting', 'Dashboards and analytics become available as they release.'],
  ['work', 'Documents and records', 'Document management, version history and approvals are forthcoming.'],
  ['settings', 'Organisation settings', 'Manage your organisation, workspace and subscription.'],
  ['continuity', 'Cloud hosting', 'Access STOXA online and receive platform updates.'],
  ['plus', 'Capacity expansion', 'Add users, locations, warehouses or POS registers as needed.'],
]

export const enterprise = [
  ['organisation', 'Multiple locations', 'Manage branches, warehouses and teams under one organisation.'],
  ['apps', 'All 12 business modules', 'See the comparison table for module availability.'],
  ['plus', 'Extra capacity', 'Add users, locations and registers as you grow.'],
  ['work', 'Implementation assistance', 'Talk to our team about onboarding for your organisation.'],
]

export const comparisonGroups = [
  { title: 'Operational Capacity', icon: 'organisation', capacity: true },
  { title: 'Platform Management', icon: 'settings', included: ['Organisation', 'Account', 'Settings', 'Subscription', 'Application'],
    forthcoming: ['Organisation Branding', 'Regional Configuration', 'Organisation Hierarchy', 'Department and Team Management'] },
  { title: 'Security and Access', icon: 'lock', included: ['Identity', 'Access', 'Tenant Data Isolation', 'Session Management', 'Authentication Security'],
    forthcoming: ['Multi-factor Authentication', 'Custom Roles', 'Granular Permissions', 'Audit', 'Activity History'] },
  { title: 'Productivity and Collaboration', icon: 'flow', forthcoming: ['Space', 'Personal Spaces', 'Team Spaces', 'Work Flow (basic V1)',
    'Task Management', 'Sequential Approvals', 'Work Flow Templates', 'Documents', 'Document Versioning', 'Document Approvals', 'Notifications'] },
  { title: 'Supply Chain Management', icon: 'work', modules: ['PROCUREMENT', 'INVENTORY', 'SRM', 'PRODUCT', 'WAREHOUSE', 'LOGISTICS'],
    forthcoming: ['Dual and Multi-stock Management'] },
  { title: 'Commerce Management', icon: 'apps', modules: ['SALES', 'CRM', 'POINT_OF_SALE'], forthcoming: ['Multi-register Operations'] },
  { title: 'Financial Management', icon: 'subscription', modules: ['FINANCE'], forthcoming: ['General Ledger', 'Accounts Payable',
    'Accounts Receivable', 'Budget Management', 'Financial Reporting', 'Multi-currency Accounting', 'Bank Reconciliation', 'Financial Controls'] },
  { title: 'Workforce and Project Management', icon: 'account', modules: ['HUMAN_RESOURCES', 'PROJECT'] },
  { title: 'Analytics and Intelligence', icon: 'insight', forthcoming: ['Insights', 'Custom Dashboards', 'Business Reporting',
    'Performance Analytics', 'Cross-module Analytics', 'Report Export'] },
  { title: 'Subscription Expansion', icon: 'plus', expansion: true },
  { title: 'Support and Reliability', icon: 'continuity', included: ['Secure Cloud Infrastructure', 'Data Protection', 'Software Updates'],
    forthcoming: ['Backup and Recovery', 'Support Application', 'System Service Status'] },
]

export const pricingFaq = trialCharge => [
  ['What is included in every STOXA subscription?', 'Shared platform capabilities and six core Business Modules: Procurement, Inventory, Finance, Product, Sales and Retail POS, subject to release availability.'],
  ['Can I customise my subscription?', 'Yes. Configure eligible Module Add-ons and Capacity Add-ons around your organisation’s requirements.'],
  ['Do Module Add-ons provide complete functionality?', 'Yes. Purchased Business Modules provide the same released functionality as modules included in your plan.'],
  ['Do I need to upgrade my plan to add more users?', 'Additional user capacity can be purchased independently when add-on management is available.'],
  ['What is a POS register?', 'An independent digital checkout station for retail transactions. Physical hardware is separate.'],
  ['Can I add more warehouses?', 'Yes. Additional warehouse capacity requires access to the Warehouse Module.'],
  ['Can I change my subscription later?', 'Changes are subject to the billing and capacity requirements displayed in your Subscription application.'],
  ['How does the free trial work?', trialCharge === trialVerificationAmountMinor
    ? 'Eligible Enterprise trials require a ' + formatKes(trialCharge) +
      ' card verification charge. Checkout confirms the charge, trial duration and renewal terms.'
    : 'Checkout confirms your card verification charge, trial duration and renewal terms.'],
  ['Will I be charged after my trial?', 'Any automatic renewal follows the terms you accepted before activation. Review the renewal date and cancellation terms before confirming.'],
  ['What happens when I cancel an add-on?', 'Access or capacity is adjusted under the subscription terms. Business records are preserved under the applicable retention policy.'],
  ['Will I be charged twice for a module when upgrading?', 'When your new subscription includes a purchased module, the separate recurring charge is removed from the revised quote.'],
  ['What payment methods are accepted?', 'Checkout displays the available Paystack payment methods for your subscription.'],
  ['Are all Business Modules immediately available?', 'Modules become available according to STOXA’s release schedule. Availability is shown before confirmation.'],
]
