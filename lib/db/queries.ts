import 'server-only'
import type { DatabaseSync } from 'node:sqlite'
import { bins, warehouses } from '@/lib/wms/data'
import type { StaffUser } from '@/lib/wms/permissions'
import { can } from '@/lib/wms/permissions'
import type { LowStockAlert, Movement, Product, Reservation } from '@/lib/wms/types'
import { clean, getDb } from './index'

export interface WmsSnapshot {
  warehouses: typeof warehouses
  bins: typeof bins
  products: Product[]
  movements: Movement[]
  reservations: Reservation[]
  alerts: LowStockAlert[]
}

function rows<T>(db: DatabaseSync, sql: string, warehouseId: number | null): T[] {
  const scoped = warehouseId === null ? sql : `${sql} WHERE warehouseId = ?`
  const order = sql.includes('FROM products') ? ' ORDER BY id' : ' ORDER BY id DESC'
  const stmt = db.prepare(scoped + order)
  const result = warehouseId === null ? stmt.all() : stmt.all(warehouseId)
  return result.map((r) => clean<T>(r))
}

/** Loads only what the signed-in staff member is allowed to see. */
export function loadSnapshot(staff: StaffUser): WmsSnapshot {
  const db = getDb()
  const scope = staff.warehouseId
  const products = rows<Product>(db, 'SELECT * FROM products', scope).map((p) =>
    can(staff.role, 'cost:view') ? p : { ...p, averageCost: 0 },
  )
  return {
    warehouses: scope === null ? warehouses : warehouses.filter((w) => w.id === scope),
    bins: scope === null ? bins : bins.filter((b) => b.warehouseId === scope),
    products,
    movements: rows<Movement>(db, 'SELECT * FROM movements', scope),
    reservations: can(staff.role, 'reservation:view')
      ? rows<Reservation>(db, 'SELECT * FROM reservations', scope)
      : [],
    alerts: rows<LowStockAlert>(db, 'SELECT * FROM alerts', scope),
  }
}
