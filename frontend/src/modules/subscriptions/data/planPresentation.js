import {
  Boxes, Building, Building2, ChartNoAxesCombined, ClipboardList, Contact,
  FolderKanban, Handshake, Network, Receipt, Sprout, Tag, Truck, Users, Wallet, Warehouse,
} from 'lucide-react'

export const tierIcons = { STARTER: Sprout, GROWTH: ChartNoAxesCombined, BUSINESS: Building2, ENTERPRISE: Network }

export const businessModulePresentation = {
  POINT_OF_SALE: ['Point of Sale', Receipt],
  INVENTORY: ['Inventory', Boxes],
  SALES: ['Sales', ChartNoAxesCombined],
  PRODUCT: ['Product', Tag],
  PROCUREMENT: ['Procurement', ClipboardList],
  CRM: ['CRM', Contact],
  FINANCE: ['Finance', Wallet],
  WAREHOUSE: ['Warehouse', Warehouse],
  SRM: ['SRM', Handshake],
  LOGISTICS: ['Logistics', Truck],
  HUMAN_RESOURCES: ['Human Resources', Users],
  PROJECT: ['Project', FolderKanban],
}

export const capacityItems = [
  { key: 'users', label: 'Users', Icon: Users },
  { key: 'branches', label: 'Branches', Icon: Building },
  { key: 'registers', label: 'Registers', Icon: Receipt },
]

export function includedCapacity(plan, key) {
  return plan.capacity?.[key] ?? (key === 'users' ? plan.includedUsers : undefined)
}
