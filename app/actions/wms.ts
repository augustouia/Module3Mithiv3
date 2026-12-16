'use server'

import type { DatabaseSync } from 'node:sqlite'
import { getCurrentStaff } from '@/lib/db/auth'
import { clean, transaction } from '@/lib/db'
import { loadSnapshot, type WmsSnapshot } from '@/lib/db/queries'
import { available, movementDirection, stockStatus } from '@/lib/wms/format'
import { allowedMovementTypes, can, type StaffUser } from '@/lib/wms/permissions'
import type { AlertStatus, Movement, MovementType, Product, Reservation } from '@/lib/wms/types'

type ActionResult = { error: string } | { snapshot: WmsSnapshot }

export interface RecordMovementInput {
  type: MovementType
  productId: number
  quantity: number
  referenceNumber?: string
  toBin?: string
  notes?: string
}

const BIN_PATTERN = /^[A-Z]-\d{2}-\d{2}-\d{2}$/
const stamp = () => new Date().toISOString().slice(0, 10).replaceAll('-', '')
const pad = (n: number, len: number) => String(n).padStart(len, '0')

function nextId(db: DatabaseSync, table: string) {
  const { id } = db.prepare(`SELECT COALESCE(MAX(id), 0) + 1 AS id FROM ${table}`).get() as { id: number }
  return id
}

function getProduct(db: DatabaseSync, id: number, staff: StaffUser) {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(id)
  const product = row ? clean<Product>(row) : undefined
  if (!product) return undefined
  if (staff.warehouseId !== null && product.warehouseId !== staff.warehouseId) return undefined
  return product
}

function insertMovement(
  db: DatabaseSync,
  staff: StaffUser,
  m: Omit<Movement, 'id' | 'reference' | 'createdAt' | 'performedBy' | 'role'>,
) {
  const id = nextId(db, 'movements')
  db.prepare(
    `INSERT INTO movements (id, reference, type, referenceType, referenceNumber, productId, warehouseId, fromBin, toBin,
      quantityBefore, quantityDelta, quantityAfter, performedBy, role, createdAt, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    `MOV-${stamp()}-${pad(id, 5)}`,
    m.type,
    m.referenceType,
    m.referenceNumber ?? null,
    m.productId,
    m.warehouseId,
    m.fromBin ?? null,
    m.toBin ?? null,
    m.quantityBefore,
    m.quantityDelta,
    m.quantityAfter,
    staff.name,
    staff.role,
    new Date().toISOString(),
    m.notes ?? null,
  )
}

function syncAlert(db: DatabaseSync, product: Product) {
  const status = stockStatus(product)
  const open = db
    .prepare("SELECT id FROM alerts WHERE productId = ? AND status IN ('ACTIVE', 'ACKNOWLEDGED') ORDER BY id DESC")
    .get(product.id) as { id: number } | undefined
  if (status === 'IN_STOCK') {
    if (open) db.prepare("UPDATE alerts SET status = 'RESOLVED' WHERE id = ?").run(open.id)
    return
  }
  if (open) {
    db.prepare('UPDATE alerts SET available = ? WHERE id = ?').run(available(product), open.id)
    return
  }
  const id = nextId(db, 'alerts')
  db.prepare(
    `INSERT INTO alerts (id, reference, productId, warehouseId, reorderPoint, available, status, priority, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)`,
  ).run(
    id,
    `ALR-${stamp()}-${pad(id, 4)}`,
    product.id,
    product.warehouseId,
    product.reorderPoint,
    available(product),
    status === 'OUT_OF_STOCK' ? 'CRITICAL' : 'HIGH',
    new Date().toISOString(),
  )
}

class ActionError extends Error {}

async function run(work: (db: DatabaseSync, staff: StaffUser) => void): Promise<ActionResult> {
  const staff = await getCurrentStaff()
  if (!staff) return { error: 'Your session has expired. Sign in again.' }
  try {
    transaction((db) => work(db, staff))
    return { snapshot: loadSnapshot(staff) }
  } catch (error) {
    if (error instanceof ActionError) return { error: error.message }
    console.error('[wms] action failed', error)
    return { error: 'Something went wrong saving that change. Try again.' }
  }
}

export async function recordMovementAction(input: RecordMovementInput) {
  return run((db, staff) => {
    const type = input?.type
    if (!can(staff.role, 'movement:record') || !allowedMovementTypes(staff.role).includes(type))
      throw new ActionError('Your role is not allowed to record this movement type.')
    const product = getProduct(db, Number(input.productId), staff)
    if (!product) throw new ActionError('Select a product from your warehouse.')
    const quantity = Number(input.quantity)
    if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 100_000)
      throw new ActionError('Quantity must be a whole number between 1 and 100,000.')

    const needsBin = type === 'BIN_TRANSFER' || type === 'QUARANTINE_MOVE'
    const toBin = typeof input.toBin === 'string' ? input.toBin.trim().toUpperCase().slice(0, 30) : ''
    if (needsBin && !BIN_PATTERN.test(toBin)) throw new ActionError('Enter a destination bin like A-01-02-03.')

    const direction = movementDirection(type)
    if (direction === 'out' && quantity > available(product))
      throw new ActionError(`Only ${available(product)} ${product.uom} available to move out.`)

    const delta = direction === 'in' ? quantity : direction === 'out' ? -quantity : 0
    const updated: Product = {
      ...product,
      physical: product.physical + delta,
      binCode: needsBin ? toBin : product.binCode,
    }
    db.prepare('UPDATE products SET physical = ?, binCode = ? WHERE id = ?').run(updated.physical, updated.binCode, product.id)
    insertMovement(db, staff, {
      type,
      referenceType: direction === 'in' ? 'PURCHASE_ORDER' : direction === 'out' ? 'SALES_ORDER' : 'ADJUSTMENT_ORDER',
      referenceNumber: typeof input.referenceNumber === 'string' ? input.referenceNumber.trim().slice(0, 60) || undefined : undefined,
      productId: product.id,
      warehouseId: product.warehouseId,
      fromBin: direction !== 'in' ? product.binCode : undefined,
      toBin: direction === 'in' ? product.binCode : needsBin ? toBin : undefined,
      quantityBefore: product.physical,
      quantityDelta: delta,
      quantityAfter: updated.physical,
      notes: typeof input.notes === 'string' ? input.notes.trim().slice(0, 500) || undefined : undefined,
    })
    syncAlert(db, updated)
  })
}

export async function settleReservationAction(id: number, outcome: 'COMMITTED' | 'RELEASED') {
  return run((db, staff) => {
    if (!can(staff.role, 'reservation:manage')) throw new ActionError('Only inventory staff can settle reservations.')
    if (outcome !== 'COMMITTED' && outcome !== 'RELEASED') throw new ActionError('Unknown reservation outcome.')
    const row = db.prepare('SELECT * FROM reservations WHERE id = ?').get(Number(id))
    const rsv = row ? clean<Reservation>(row) : undefined
    if (!rsv || (rsv.status !== 'ACTIVE' && rsv.status !== 'PARTIAL'))
      throw new ActionError('That reservation is no longer open.')
    const product = getProduct(db, rsv.productId, staff)
    if (!product) throw new ActionError('Product not found.')

    const committed = outcome === 'COMMITTED'
    const physical = committed ? Math.max(0, product.physical - rsv.reserved) : product.physical
    const updated: Product = { ...product, reserved: Math.max(0, product.reserved - rsv.reserved), physical }
    db.prepare('UPDATE reservations SET status = ? WHERE id = ?').run(outcome, rsv.id)
    db.prepare('UPDATE products SET reserved = ?, physical = ? WHERE id = ?').run(updated.reserved, physical, product.id)
    insertMovement(db, staff, {
      type: committed ? 'RESERVATION_COMMIT' : 'RESERVATION_RELEASE',
      referenceType: 'RESERVATION',
      referenceNumber: rsv.reference,
      productId: product.id,
      warehouseId: product.warehouseId,
      quantityBefore: product.physical,
      quantityDelta: physical - product.physical,
      quantityAfter: physical,
    })
    syncAlert(db, updated)
  })
}

const ALERT_STATUSES: AlertStatus[] = ['ACKNOWLEDGED', 'RESOLVED', 'SUPPRESSED']

export async function setAlertStatusAction(id: number, status: AlertStatus) {
  return run((db, staff) => {
    if (!can(staff.role, 'alert:acknowledge')) throw new ActionError('Only inventory staff can update alerts.')
    if (!ALERT_STATUSES.includes(status)) throw new ActionError('Unknown alert status.')
    const alert = db.prepare('SELECT warehouseId FROM alerts WHERE id = ?').get(Number(id)) as { warehouseId: number } | undefined
    if (!alert || (staff.warehouseId !== null && alert.warehouseId !== staff.warehouseId))
      throw new ActionError('Alert not found.')
    db.prepare('UPDATE alerts SET status = ? WHERE id = ?').run(status, Number(id))
  })
}
