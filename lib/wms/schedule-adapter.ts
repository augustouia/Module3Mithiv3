import type { ScheduleTask, TaskType } from './schedule'
import type { WmsSnapshot } from '@/lib/db/tidb-queries'
import type { StaffUser } from '@/lib/wms/permissions'
import { format, addDays, startOfWeek, parseISO } from 'date-fns'

export function dbScheduleToUi(
  snapshot: WmsSnapshot,
  staff: StaffUser,
  now: Date = new Date(),
): ScheduleTask[] {
  const tasks: ScheduleTask[] = []
  let seq = 0

  const addTask = (
    date: Date,
    start: number,
    duration: number,
    type: TaskType,
    title: string,
    qty: number,
    location: string,
    reference: string,
    done: boolean,
  ) => {
    tasks.push({
      id: `tsk-${++seq}`,
      date: format(date, 'yyyy-MM-dd'),
      start,
      duration,
      type,
      title,
      qty,
      location,
      reference,
      assignee: staff.name,
      done,
    })
  }

  const weekStart = startOfWeek(now, { weekStartsOn: 1 }) // Monday
  const warehouseName = staff.warehouseId
    ? snapshot.warehouses.find(w => w.id === staff.warehouseId)?.name
    : 'All Warehouses'

  // 1. Stock-in tasks from recent receipts (movements with STOCK_IN_RECEIPT)
  const recentReceipts = snapshot.movements
    .filter(m => m.type === 'STOCK_IN_RECEIPT')
    .slice(0, 5)
  recentReceipts.forEach((mov, idx) => {
    const product = snapshot.products.find(p => p.id === mov.productId)
    const dayOffset = Math.max(0, idx - 2) // Spread over a few days
    const taskDate = addDays(weekStart, dayOffset)
    addTask(
      taskDate,
      8 + (idx % 2) * 2, // 8am or 10am
      1.5,
      'in',
      product?.name ?? `Product ${mov.productId}`,
      mov.quantityDelta,
      mov.toBin ?? 'Dock A',
      mov.referenceNumber ?? mov.reference,
      mov.createdAt < now.toISOString(),
    )
  })

  // 2. Stock-out tasks from recent sales
  const recentSales = snapshot.movements
    .filter(m => m.type === 'STOCK_OUT_SALES')
    .slice(0, 5)
  recentSales.forEach((mov, idx) => {
    const product = snapshot.products.find(p => p.id === mov.productId)
    const dayOffset = Math.max(0, idx - 1)
    const taskDate = addDays(weekStart, dayOffset + 1)
    addTask(
      taskDate,
      13 + (idx % 2), // 1pm or 2pm
      1,
      'out',
      product?.name ?? `Product ${mov.productId}`,
      Math.abs(mov.quantityDelta),
      mov.fromBin ?? 'Dock B',
      mov.referenceNumber ?? mov.reference,
      mov.createdAt < now.toISOString(),
    )
  })

  // 3. Cycle count tasks from alerts (low stock items needing verification)
  const lowStockProducts = snapshot.products
    .filter(p => {
      const available = p.physical - p.reserved
      return available <= p.reorderPoint && available > 0
    })
    .slice(0, 3)
  lowStockProducts.forEach((product, idx) => {
    const taskDate = addDays(weekStart, idx + 2)
    addTask(
      taskDate,
      7 + idx,
      2,
      'count',
      `Cycle count · ${product.name}`,
      0,
      product.binCode,
      `CC-${format(taskDate, 'MMdd')}-${String(idx + 1).padStart(2, '0')}`,
      false,
    )
  })

  // 4. Bin transfer tasks from recent bin transfers
  const recentTransfers = snapshot.movements
    .filter(m => m.type === 'BIN_TRANSFER')
    .slice(0, 3)
  recentTransfers.forEach((mov, idx) => {
    const product = snapshot.products.find(p => p.id === mov.productId)
    const taskDate = addDays(weekStart, idx + 1)
    addTask(
      taskDate,
      10 + idx,
      1,
      'move',
      product?.name ?? `Product ${mov.productId}`,
      Math.abs(mov.quantityDelta),
      mov.toBin ?? mov.fromBin ?? 'Bin A-01',
      mov.reference,
      mov.createdAt < now.toISOString(),
    )
  })

  // 5. Reservation tasks from active reservations
  const activeReservations = snapshot.reservations
    .filter(r => r.status === 'ACTIVE' || r.status === 'PARTIAL')
    .slice(0, 4)
  activeReservations.forEach((rsv, idx) => {
    const product = snapshot.products.find(p => p.id === rsv.productId)
    const taskDate = addDays(weekStart, idx + 2)
    addTask(
      taskDate,
      9 + (idx % 2) * 2, // 9am or 11am
      1,
      'res',
      product?.name ?? `Product ${rsv.productId}`,
      rsv.reserved,
      product?.binCode ?? 'Bin A-07',
      rsv.reference,
      false,
    )
  })

  // 6. Damage/adjustment review from damaged products
  const damagedProducts = snapshot.products
    .filter(p => p.damaged > 0)
    .slice(0, 2)
  damagedProducts.forEach((product, idx) => {
    const taskDate = addDays(weekStart, idx + 3)
    addTask(
      taskDate,
      15,
      1,
      'count',
      `Damage review · ${product.name}`,
      product.damaged,
      'Office',
      `ADJ-${format(taskDate, 'MMdd')}-${String(idx + 1).padStart(3, '0')}`,
      false,
    )
  })

  // 7. Weekly inventory report (always on Friday)
  const friday = addDays(weekStart, 4) // Friday
  addTask(
    friday,
    16,
    1.5,
    'count',
    'Weekly inventory report',
    0,
    'Office',
    `RPT-W${format(friday, 'ww')}`,
    false,
  )

  // 8. Pick waves from warehouse operations
  if (staff.role === 'WAREHOUSE_PERSONNEL') {
    const pickDays = [0, 2, 4] // Mon, Wed, Fri
    pickDays.forEach((dayOffset, idx) => {
      const taskDate = addDays(weekStart, dayOffset)
      addTask(
        taskDate,
        7.5,
        1,
        'out',
        `Pick wave · ${format(taskDate, 'EEE')}`,
        10 + idx * 5,
        'Dock B',
        `WAVE-${format(taskDate, 'MMdd')}-AM`,
        taskDate < now,
      )
    })
  }

  return tasks.sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date)
    if (dateCompare !== 0) return dateCompare
    return a.start - b.start
  })
}