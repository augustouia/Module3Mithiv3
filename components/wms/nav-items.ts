import { canAccessRoute, type StaffRole } from '@/lib/wms/permissions'

export type NavItem = { href: string; label: string; description: string }
export type NavSection = { label: string; items: NavItem[] }

export const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Operations',
    items: [
      { href: '/', label: 'Dashboard', description: 'Stock health at a glance' },
      { href: '/warehouses', label: 'Warehouse Map', description: 'Zones, racks & bin occupancy' },
      { href: '/inventory', label: 'Inventory', description: 'Physical, reserved & available stock' },
      { href: '/movements', label: 'Stock Movements', description: 'Immutable movement ledger' },
      { href: '/schedule', label: 'Schedule', description: 'Inventory tasks & cycle counts' },
    ],
  },
  {
    label: 'Control',
    items: [
      { href: '/reservations', label: 'Reservations', description: 'Cart & order holds' },
      { href: '/alerts', label: 'Low Stock Alerts', description: 'Reorder point breaches' },
      { href: '/reports', label: 'Reports', description: 'Valuation & ABC analysis' },
    ],
  },
]

export const NAV_ITEMS: NavItem[] = NAV_SECTIONS.flatMap((s) => s.items)

export function navSectionsFor(role: StaffRole): NavSection[] {
  return NAV_SECTIONS.map((s) => ({ ...s, items: s.items.filter((i) => canAccessRoute(role, i.href)) })).filter(
    (s) => s.items.length > 0,
  )
}
