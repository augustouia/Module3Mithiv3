'use server'

import { getCurrentStaff } from '@/lib/db/auth.tidb'
import { loadTidbSnapshot, ensureTidbReady, recordMovement as recordMovementTidb, updateProductQuantities, upsertReservation, acknowledgeAlert } from '@/lib/db/tidb-queries'
import { available, movementDirection, stockStatus } from '@/lib/wms/format'
import { allowedMovementTypes, can, type StaffUser } from '@/lib/wms/permissions'
import type { AlertStatus, Movement, MovementType, Product, Reservation } from '@/lib/wms/types'

type ActionResult = { error: string } | { snapshot: Awaited<ReturnType<typeof loadTidbSnapshot>> }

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

function getProductFromSnapshot(snapshot: Awaited<ReturnType<typeof loadTidbSnapshot>>, id: number, staff: StaffUser) {
  const product = snapshot.products.find(p => p.id === id)
  if (!product) return undefined
  if (staff.warehouseId !== null && product.warehouseId !== staff.warehouseId) return undefined
  return product
}

async function syncAlert(product: Product) {
  const status = stockStatus(product)
  // For TiDB, we'd check existing alerts - simplified for now
  // In production, you'd query the alerts table
}

class ActionError extends Error {}

async function run(work: (staff: StaffUser) => Promise<void>): Promise<ActionResult> {
  // Ensure TiDB is initialized
  await ensureTidbReady()

  const staff = await getCurrentStaff()
  if (!staff) return { error: 'Your session has expired. Sign in again.' }
  try {
    await work(staff)
    const snapshot = await loadTidbSnapshot(staff)
    return { snapshot }
  } catch (error) {
    if (error instanceof ActionError) return { error: error.message }
    console.error('[wms] action failed', error)
    return { error: 'Something went wrong saving that change. Try again.' }
  }
}

export async function recordMovementAction(input: RecordMovementInput) {
  return run(async (staff) => {
    const type = input?.type
    if (!can(staff.role, 'movement:record') || !allowedMovementTypes(staff.role).includes(type))
      throw new ActionError('Your role is not allowed to record this movement type.')

    // Load current snapshot to get product
    const snapshot = await loadTidbSnapshot(staff)
    const product = getProductFromSnapshot(snapshot, Number(input.productId), staff)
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

    // Update product quantities in TiDB
    await updateProductQuantities(product.id, updated.physical, updated.reserved, updated.damaged)

    // Record the movement
    await recordMovementTidb({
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
      performedBy: staff.name,
      role: staff.role,
      createdAt: new Date().toISOString(),
      notes: typeof input.notes === 'string' ? input.notes.trim().slice(0, 500) || undefined : undefined,
    })

    await syncAlert(updated)
  })
}

export async function settleReservationAction(id: number, outcome: 'COMMITTED' | 'RELEASED') {
  return run(async (staff) => {
    if (!can(staff.role, 'reservation:manage')) throw new ActionError('Only inventory staff can settle reservations.')
    if (outcome !== 'COMMITTED' && outcome !== 'RELEASED') throw new ActionError('Unknown reservation outcome.')

    const snapshot = await loadTidbSnapshot(staff)
    const rsv = snapshot.reservations.find(r => r.id === id)
    if (!rsv || (rsv.status !== 'ACTIVE' && rsv.status !== 'PARTIAL'))
      throw new ActionError('That reservation is no longer open.')
    const product = getProductFromSnapshot(snapshot, rsv.productId, staff)
    if (!product) throw new ActionError('Product not found.')

    const committed = outcome === 'COMMITTED'
    const physical = committed ? Math.max(0, product.physical - rsv.reserved) : product.physical
    const updated: Product = { ...product, reserved: Math.max(0, product.reserved - rsv.reserved), physical }

    await updateProductQuantities(product.id, updated.physical, updated.reserved, updated.damaged)

    // Update reservation status
    await upsertReservation({
      ...rsv,
      status: outcome,
    })

    // Record the movement
    await recordMovementTidb({
      type: committed ? 'RESERVATION_COMMIT' : 'RESERVATION_RELEASE',
      referenceType: 'RESERVATION',
      referenceNumber: rsv.reference,
      productId: product.id,
      warehouseId: product.warehouseId,
      quantityBefore: product.physical,
      quantityDelta: physical - product.physical,
      quantityAfter: physical,
      performedBy: staff.name,
      role: staff.role,
      createdAt: new Date().toISOString(),
    })

    await syncAlert(updated)
  })
}

const ALERT_STATUSES: AlertStatus[] = ['ACKNOWLEDGED', 'RESOLVED', 'SUPPRESSED']

export async function setAlertStatusAction(id: number, status: AlertStatus) {
  return run(async (staff) => {
    if (!can(staff.role, 'alert:acknowledge')) throw new ActionError('Only inventory staff can update alerts.')
    if (!ALERT_STATUSES.includes(status)) throw new ActionError('Unknown alert status.')

    const snapshot = await loadTidbSnapshot(staff)
    const alert = snapshot.alerts.find(a => a.id === id)
    if (!alert || (staff.warehouseId !== null && alert.warehouseId !== staff.warehouseId))
      throw new ActionError('Alert not found.')

    await acknowledgeAlert(id)
  })
}