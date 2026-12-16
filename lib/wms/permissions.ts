import type { MovementType } from './types'

export type StaffRole = 'WAREHOUSE_PERSONNEL' | 'INVENTORY_STAFF'

export interface StaffUser {
  id: string
  email: string
  name: string
  role: StaffRole
  shift: string
  /** Warehouse staff are scoped to one site; inventory staff (null) see every warehouse. */
  warehouseId: number | null
  assignedWarehouse: string
}

export const ROLE_LABEL: Record<StaffRole, string> = {
  WAREHOUSE_PERSONNEL: 'Warehouse Staff',
  INVENTORY_STAFF: 'Inventory Staff',
}

export const ROLE_SUMMARY: Record<StaffRole, string> = {
  WAREHOUSE_PERSONNEL: 'Receive, pick, put away and move stock between bins on the floor.',
  INVENTORY_STAFF: 'Adjust counts, manage reservations, resolve alerts and export reports.',
}

export type Permission =
  | 'movement:record'
  | 'reservation:view'
  | 'reservation:manage'
  | 'alert:acknowledge'
  | 'alert:receive'
  | 'cost:view'
  | 'report:view'
  | 'report:export'

export const PERMISSION_LABEL: Record<Permission, string> = {
  'movement:record': 'Record stock movements',
  'reservation:view': 'View reservations',
  'reservation:manage': 'Commit or release reservations',
  'alert:acknowledge': 'Acknowledge low stock alerts',
  'alert:receive': 'Receive low stock alerts',
  'cost:view': 'See unit cost and stock value',
  'report:view': 'View inventory reports',
  'report:export': 'Export reports to Excel',
}

export const ALL_PERMISSIONS = Object.keys(PERMISSION_LABEL) as Permission[]

const ROLE_PERMISSIONS: Record<StaffRole, Permission[]> = {
  WAREHOUSE_PERSONNEL: ['movement:record', 'alert:receive'],
  INVENTORY_STAFF: [
    'movement:record',
    'reservation:view',
    'reservation:manage',
    'alert:acknowledge',
    'cost:view',
    'report:view',
    'report:export',
  ],
}

export function can(role: StaffRole, permission: Permission) {
  return ROLE_PERMISSIONS[role].includes(permission)
}

export const MOVEMENT_GROUPS: Record<StaffRole, { group: string; types: MovementType[] }[]> = {
  WAREHOUSE_PERSONNEL: [
    { group: 'Stock in', types: ['STOCK_IN_RECEIPT', 'STOCK_IN_RETURN', 'STOCK_IN_TRANSFER'] },
    { group: 'Stock out', types: ['STOCK_OUT_SALES', 'STOCK_OUT_TRANSFER', 'STOCK_OUT_VENDOR_RETURN'] },
    { group: 'Internal', types: ['BIN_TRANSFER', 'QUARANTINE_MOVE'] },
  ],
  INVENTORY_STAFF: [
    { group: 'Adjustments', types: ['ADJUSTMENT_FOUND', 'ADJUSTMENT_DAMAGE', 'ADJUSTMENT_EXPIRY', 'ADJUSTMENT_THEFT_LOSS'] },
    { group: 'Internal', types: ['QUARANTINE_MOVE'] },
  ],
}

export function allowedMovementTypes(role: StaffRole): MovementType[] {
  return MOVEMENT_GROUPS[role].flatMap((g) => g.types)
}

const ROLE_ROUTES: Record<StaffRole, string[]> = {
  WAREHOUSE_PERSONNEL: ['/', '/warehouses', '/inventory', '/movements', '/alerts', '/schedule'],
  INVENTORY_STAFF: ['/', '/warehouses', '/inventory', '/movements', '/reservations', '/alerts', '/reports', '/schedule'],
}

export function canAccessRoute(role: StaffRole, pathname: string) {
  return ROLE_ROUTES[role].some((r) => (r === '/' ? pathname === '/' : pathname === r || pathname.startsWith(`${r}/`)))
}

export const SESSION_COOKIE = 'mithi_staff'

export const SUPPORT_URL = process.env.NEXT_PUBLIC_SUPPORT_URL || 'https://mithi-support.vercel.app'
