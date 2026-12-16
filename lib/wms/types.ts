export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'

export type BinType =
  | 'STANDARD'
  | 'BULK'
  | 'COLD_STORAGE'
  | 'HAZMAT'
  | 'QUARANTINE'
  | 'PICKING'
  | 'PACKING'

export type MovementType =
  | 'STOCK_IN_RECEIPT'
  | 'STOCK_IN_RETURN'
  | 'STOCK_IN_TRANSFER'
  | 'STOCK_IN_ADJUSTMENT_POS'
  | 'STOCK_IN_PRODUCTION'
  | 'STOCK_OUT_SALES'
  | 'STOCK_OUT_TRANSFER'
  | 'STOCK_OUT_ADJUSTMENT_NEG'
  | 'STOCK_OUT_VENDOR_RETURN'
  | 'STOCK_OUT_DONATION'
  | 'RESERVATION_CREATE'
  | 'RESERVATION_COMMIT'
  | 'RESERVATION_RELEASE'
  | 'RESERVATION_EXPIRE'
  | 'ADJUSTMENT_CYCLE_COUNT'
  | 'ADJUSTMENT_DAMAGE'
  | 'ADJUSTMENT_EXPIRY'
  | 'ADJUSTMENT_THEFT_LOSS'
  | 'ADJUSTMENT_FOUND'
  | 'BIN_TRANSFER'
  | 'QUARANTINE_MOVE'
  | 'REPACK'
  | 'KIT_ASSEMBLY'
  | 'KIT_DISASSEMBLY'

export type ReferenceType =
  | 'PURCHASE_ORDER'
  | 'SALES_ORDER'
  | 'TRANSFER_ORDER'
  | 'RETURN_ORDER'
  | 'ADJUSTMENT_ORDER'
  | 'RESERVATION'
  | 'CYCLE_COUNT'
  | 'MANUAL'
  | 'PRODUCTION_ORDER'
  | 'VENDOR_RETURN'
  | 'OTHER'

export type UserRole = 'INVENTORY_STAFF' | 'WAREHOUSE_PERSONNEL' | 'SELLER' | 'SYSTEM' | 'API'

export type ReservationStatus =
  | 'PENDING'
  | 'ACTIVE'
  | 'PARTIAL'
  | 'COMMITTED'
  | 'RELEASED'
  | 'EXPIRED'
  | 'CANCELLED'

export type AlertStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED' | 'SUPPRESSED'
export type AlertPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

export interface Warehouse {
  id: number
  code: string
  name: string
  city: string
  province: string
  capacityPallets: number
  capacityM3: number
  contactName: string
  isActive: boolean
}

export interface StorageBin {
  id: number
  warehouseId: number
  zone: string
  aisle: string
  rack: string
  bin: string
  code: string
  label: string
  type: BinType
  occupancy: number
  volumeM3: number
  itemCount: number
  maxWeightKg: number
}

export interface Product {
  id: number
  sku: string
  name: string
  brand: string
  store: string
  category: string
  uom: 'PCS' | 'BOX' | 'PALLET' | 'KG' | 'L' | 'M'
  image: string
  reorderPoint: number
  reorderQuantity: number
  averageCost: number
  abc: 'A' | 'B' | 'C'
  warehouseId: number
  binCode: string
  lotNumber?: string
  expiryDate?: string
  physical: number
  reserved: number
  damaged: number
}

export interface Movement {
  id: number
  reference: string
  type: MovementType
  referenceType: ReferenceType
  referenceNumber?: string
  productId: number
  warehouseId: number
  fromBin?: string
  toBin?: string
  quantityBefore: number
  quantityDelta: number
  quantityAfter: number
  performedBy: string
  role: UserRole
  createdAt: string
  notes?: string
}

export interface Reservation {
  id: number
  reference: string
  referenceType: 'CART' | 'ORDER' | 'QUOTE' | 'TRANSFER' | 'MANUAL'
  productId: number
  warehouseId: number
  requested: number
  reserved: number
  status: ReservationStatus
  createdAt: string
  expiresAt: string
}

export interface LowStockAlert {
  id: number
  reference: string
  productId: number
  warehouseId: number
  reorderPoint: number
  available: number
  status: AlertStatus
  priority: AlertPriority
  createdAt: string
}
