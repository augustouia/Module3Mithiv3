import type { MovementType, Product, StockStatus } from './types'

export const NOW = new Date('2026-12-09T12:00:00+08:00')

const peso = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  maximumFractionDigits: 2,
})
const pesoCompact = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const number = new Intl.NumberFormat('en-PH')

export const formatPeso = (value: number) => peso.format(value)
export const formatPesoCompact = (value: number) => pesoCompact.format(value)
export const formatNumber = (value: number) => number.format(value)

const dateTime = new Intl.DateTimeFormat('en-PH', {
  timeZone: 'Asia/Manila',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
const dateOnly = new Intl.DateTimeFormat('en-PH', {
  timeZone: 'Asia/Manila',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
})

export const formatDateTime = (iso: string) => dateTime.format(new Date(iso))
export const formatDate = (iso: string | Date) =>
  dateOnly.format(typeof iso === 'string' ? new Date(iso) : iso)

export function relativeFromNow(iso: string) {
  const diffMin = Math.round((new Date(iso).getTime() - NOW.getTime()) / 60000)
  const abs = Math.abs(diffMin)
  const unit = abs >= 1440 ? `${Math.round(abs / 1440)}d` : abs >= 60 ? `${Math.round(abs / 60)}h` : `${abs}m`
  return diffMin >= 0 ? `in ${unit}` : `${unit} ago`
}

export const available = (p: Pick<Product, 'physical' | 'reserved'>) => p.physical - p.reserved

export function stockStatus(p: Pick<Product, 'physical' | 'reserved' | 'reorderPoint'>): StockStatus {
  const avail = available(p)
  if (avail <= 0) return 'OUT_OF_STOCK'
  if (avail <= p.reorderPoint) return 'LOW_STOCK'
  return 'IN_STOCK'
}

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = {
  IN_STOCK: 'In Stock',
  LOW_STOCK: 'Low Stock',
  OUT_OF_STOCK: 'Out of Stock',
}

export type MovementDirection = 'in' | 'out' | 'reservation' | 'internal'

export function movementDirection(type: MovementType): MovementDirection {
  if (type.startsWith('STOCK_IN') || type === 'ADJUSTMENT_FOUND') return 'in'
  if (
    type.startsWith('STOCK_OUT') ||
    type === 'ADJUSTMENT_DAMAGE' ||
    type === 'ADJUSTMENT_EXPIRY' ||
    type === 'ADJUSTMENT_THEFT_LOSS'
  )
    return 'out'
  if (type.startsWith('RESERVATION')) return 'reservation'
  return 'internal'
}

export const MOVEMENT_LABEL: Record<MovementType, string> = {
  STOCK_IN_RECEIPT: 'Receipt',
  STOCK_IN_RETURN: 'Customer Return',
  STOCK_IN_TRANSFER: 'Transfer In',
  STOCK_IN_ADJUSTMENT_POS: 'Positive Adjustment',
  STOCK_IN_PRODUCTION: 'Production',
  STOCK_OUT_SALES: 'Sales Fulfillment',
  STOCK_OUT_TRANSFER: 'Transfer Out',
  STOCK_OUT_ADJUSTMENT_NEG: 'Negative Adjustment',
  STOCK_OUT_VENDOR_RETURN: 'Vendor Return',
  STOCK_OUT_DONATION: 'Donation',
  RESERVATION_CREATE: 'Reserved',
  RESERVATION_COMMIT: 'Reservation Committed',
  RESERVATION_RELEASE: 'Reservation Released',
  RESERVATION_EXPIRE: 'Reservation Expired',
  ADJUSTMENT_CYCLE_COUNT: 'Cycle Count',
  ADJUSTMENT_DAMAGE: 'Damage Write-off',
  ADJUSTMENT_EXPIRY: 'Expiry Disposal',
  ADJUSTMENT_THEFT_LOSS: 'Theft / Loss',
  ADJUSTMENT_FOUND: 'Found Stock',
  BIN_TRANSFER: 'Bin Transfer',
  QUARANTINE_MOVE: 'Quarantine Move',
  REPACK: 'Repack',
  KIT_ASSEMBLY: 'Kit Assembly',
  KIT_DISASSEMBLY: 'Kit Disassembly',
}

export const BIN_TYPE_LABEL: Record<string, string> = {
  STANDARD: 'Standard',
  BULK: 'Bulk',
  COLD_STORAGE: 'Cold Storage',
  HAZMAT: 'Hazmat',
  QUARANTINE: 'Quarantine',
  PICKING: 'Picking',
  PACKING: 'Packing',
}

export const humanize = (value: string) =>
  value
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
