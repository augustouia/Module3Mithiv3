'use client'

import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { available, formatNumber, formatPeso, stockStatus } from '@/lib/wms/format'
import type { Product, StockStatus } from '@/lib/wms/types'
import { PageHeader, SegmentedControl, StockBadge } from '../shared'
import { useWms } from '../wms-provider'
import { ProductSheet } from './product-sheet'

type Filter = 'ALL' | StockStatus

function ProductCard({ product, onOpen, showCost }: { product: Product; onOpen: () => void; showCost: boolean }) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-secondary">
        <Image src={product.image} alt={product.name} fill sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
        <StockBadge status={stockStatus(product)} className="absolute left-2 top-2" />
      </div>
      <div className="flex flex-col gap-0.5 px-1">
        <p className="text-xs text-muted-foreground">{product.sku}</p>
        <h3 className="truncate font-heading text-sm font-semibold">{product.name}</h3>
      </div>
      <dl className="grid grid-cols-2 gap-y-2 rounded-xl border border-border p-3 text-xs">
        <dt className="text-muted-foreground">Available</dt>
        <dd className="text-right font-semibold tabular-nums">{formatNumber(Math.max(0, available(product)))} {product.uom}</dd>
        <dt className="text-muted-foreground">Reserved</dt>
        <dd className="text-right font-semibold tabular-nums">{product.reserved}</dd>
        {showCost ? (
          <>
            <dt className="text-muted-foreground">Total value</dt>
            <dd className="text-right font-semibold tabular-nums">{formatPeso(product.physical * product.averageCost)}</dd>
          </>
        ) : (
          <>
            <dt className="text-muted-foreground">Bin</dt>
            <dd className="text-right font-semibold">{product.binCode}</dd>
          </>
        )}
      </dl>
      <button
        type="button"
        onClick={onOpen}
        className="h-10 rounded-xl bg-secondary text-sm font-semibold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
      >
        View details
      </button>
    </article>
  )
}

export function InventoryBrowser() {
  const { products, warehouses, openMovementDialog, can, user } = useWms()
  const showCost = can('cost:view')
  const params = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [filter, setFilter] = useState<Filter>('ALL')
  const [warehouseId, setWarehouseId] = useState('all')
  const [openId, setOpenId] = useState<number | null>(null)

  const q = query.trim().toLowerCase()
  const visible = products.filter(
    (p) =>
      (filter === 'ALL' || stockStatus(p) === filter) &&
      (warehouseId === 'all' || p.warehouseId === Number(warehouseId)) &&
      (!q || [p.name, p.sku, p.binCode, p.brand, p.category].some((v) => v.toLowerCase().includes(q))),
  )
  const totalQty = visible.reduce((s, p) => s + p.physical, 0)
  const totalValue = visible.reduce((s, p) => s + p.physical * p.averageCost, 0)

  return (
    <>
      <PageHeader
        title="All Inventory Items"
        description="Physical, reserved and available stock across every warehouse in real time."
        actions={
          <button
            type="button"
            onClick={() => openMovementDialog(user.role === 'WAREHOUSE_PERSONNEL' ? 'STOCK_IN_RECEIPT' : 'ADJUSTMENT_FOUND')}
            className="flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-brand-deep"
          >
            <Plus className="size-4" aria-hidden="true" />
            {user.role === 'WAREHOUSE_PERSONNEL' ? 'Receive stock' : 'Adjust count'}
          </button>
        }
      />

      <div className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex h-11 w-full max-w-sm items-center gap-2 rounded-xl border border-border bg-card px-3">
          <Search className="size-4 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="inv-search" className="sr-only">Filter inventory</label>
          <input
            id="inv-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, SKU, bin…"
            className="h-full w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            label="Stock status"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'ALL', label: 'All' },
              { value: 'IN_STOCK', label: 'In stock' },
              { value: 'LOW_STOCK', label: 'Low' },
              { value: 'OUT_OF_STOCK', label: 'Out' },
            ]}
          />
          <label htmlFor="inv-wh" className="sr-only">Warehouse</label>
          <select
            id="inv-wh"
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
            className="h-10 rounded-xl border border-border bg-card px-3 text-xs font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <option value="all">All warehouses</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Items: <span className="font-semibold text-foreground">{visible.length}</span>
        <span className="mx-2" aria-hidden="true">·</span>
        Total quantity: <span className="font-semibold tabular-nums text-foreground">{formatNumber(totalQty)}</span>
        {showCost && (
          <>
            <span className="mx-2" aria-hidden="true">·</span>
            Total value: <span className="font-semibold tabular-nums text-foreground">{formatPeso(totalValue)}</span>
          </>
        )}
      </p>

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          No items match these filters.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {visible.map((p) => (
            <ProductCard key={p.id} product={p} showCost={showCost} onOpen={() => setOpenId(p.id)} />
          ))}
        </div>
      )}

      <ProductSheet productId={openId} onClose={() => setOpenId(null)} />
    </>
  )
}
