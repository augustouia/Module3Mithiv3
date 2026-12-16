import 'server-only'
import type { StaffUser } from '@/lib/wms/permissions'
import { can } from '@/lib/wms/permissions'
import type { LowStockAlert, Movement, Product, Reservation, StorageBin, Warehouse } from '@/lib/wms/types'
import { tidbQuery, initTidbSchema, seedTidbIfEmpty } from './tidb'

export interface WmsSnapshot {
  warehouses: Warehouse[]
  bins: StorageBin[]
  products: Product[]
  movements: Movement[]
  reservations: Reservation[]
  alerts: LowStockAlert[]
}

/** No auto-init, no auto-seed — assume tables/views exist in TiDB Cloud */
export async function ensureTidbReady(): Promise<void> {
  // initTidbSchema() disabled
  // seedTidbIfEmpty() disabled
}

/** Loads only what the signed-in staff member is allowed to see. */
export async function loadTidbSnapshot(staff: StaffUser): Promise<WmsSnapshot> {
  const scope = staff.warehouseId

  const warehouseClause = scope === null ? '' : 'WHERE warehouseId = ?'
  const warehouseParams = scope === null ? [] : [scope]

  const [products, movements, reservations, alerts, warehouses, bins] = await Promise.all([
    tidbQuery<Product>(`SELECT * FROM products ${warehouseClause} ORDER BY id`, warehouseParams),
    tidbQuery<Movement>(`SELECT * FROM movements ${warehouseClause} ORDER BY id DESC`, warehouseParams),
    can(staff.role, 'reservation:view')
      ? tidbQuery<Reservation>(`SELECT * FROM reservations ${warehouseClause} ORDER BY id DESC`, warehouseParams)
      : Promise.resolve([] as Reservation[]),
    tidbQuery<LowStockAlert>(`SELECT * FROM alerts ${warehouseClause} ORDER BY id DESC`, warehouseParams),
    tidbQuery<Warehouse>(`SELECT * FROM warehouses_view ${warehouseClause} ORDER BY id`, warehouseParams),
    tidbQuery<StorageBin>(`SELECT * FROM bins ${warehouseClause} ORDER BY id`, warehouseParams),
  ])

  // Filter cost if not permitted
  const filteredProducts = products.map((p) =>
    can(staff.role, 'cost:view') ? p : { ...p, averageCost: 0 }
  )

  return {
    warehouses,
    bins,
    products: filteredProducts,
    movements,
    reservations,
    alerts,
  }
}

/** Get a single staff user by ID */
export async function getStaffById(id: string) {
  const rows = await tidbQuery<any>('SELECT * FROM staff WHERE id = ?', [id])
  return rows[0]
}

/** Get a staff user by email */
export async function getStaffByEmail(email: string) {
  const rows = await tidbQuery<any>('SELECT * FROM staff WHERE email = ?', [email])
  return rows[0]
}

/** Create a session token */
export async function createSession(token: string, staffId: string, expiresAt: number) {
  await tidbQuery('INSERT INTO sessions (token, staffId, expiresAt) VALUES (?, ?, ?)', [token, staffId, expiresAt])
}

/** Get session by token */
export async function getSession(token: string) {
  const rows = await tidbQuery<any>('SELECT * FROM sessions WHERE token = ? AND expiresAt > ?', [token, Date.now()])
  return rows[0]
}

/** Delete session */
export async function deleteSession(token: string) {
  await tidbQuery('DELETE FROM sessions WHERE token = ?', [token])
}

/** Record a stock movement */
export async function recordMovement(movement: Omit<Movement, 'id'>) {
  const result = await tidbQuery<any>(
    `INSERT INTO movements (reference, type, referenceType, referenceNumber, productId, warehouseId, fromBin, toBin, quantityBefore, quantityDelta, quantityAfter, performedBy, role, createdAt, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [movement.reference, movement.type, movement.referenceType, movement.referenceNumber ?? null, movement.productId,
     movement.warehouseId, movement.fromBin ?? null, movement.toBin ?? null, movement.quantityBefore, movement.quantityDelta,
     movement.quantityAfter, movement.performedBy, movement.role, movement.createdAt, movement.notes ?? null]
  )
  return result
}

/** Update product quantities */
export async function updateProductQuantities(productId: number, physical: number, reserved: number, damaged: number) {
  await tidbQuery(
    'UPDATE products SET physical = ?, reserved = ?, damaged = ? WHERE id = ?',
    [physical, reserved, damaged, productId]
  )
}

/** Create or update reservation */
export async function upsertReservation(reservation: Omit<Reservation, 'id'>) {
  await tidbQuery(
    `INSERT INTO reservations (reference, referenceType, productId, warehouseId, requested, reserved, status, createdAt, expiresAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE reserved = VALUES(reserved), status = VALUES(status)`,
    [reservation.reference, reservation.referenceType, reservation.productId, reservation.warehouseId,
     reservation.requested, reservation.reserved, reservation.status, reservation.createdAt, reservation.expiresAt]
  )
}

/** Acknowledge alert */
export async function acknowledgeAlert(alertId: number) {
  await tidbQuery('UPDATE alerts SET status = ? WHERE id = ?', ['ACKNOWLEDGED', alertId])
}

/** Get product by ID with bin info */
export async function getProductWithBin(productId: number) {
  const rows = await tidbQuery<any>(
    `SELECT p.*, b.code as binCode, b.zone, b.aisle, b.rack, b.bin
     FROM products p
     LEFT JOIN bins b ON p.binCode = b.code AND p.warehouseId = b.warehouseId
     WHERE p.id = ?`,
    [productId]
  )
  return rows[0]
}