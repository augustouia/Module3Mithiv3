'use client'

import Image from 'next/image'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { MOVEMENT_LABEL, available, formatDate, formatDateTime, formatPeso, stockStatus } from '@/lib/wms/format'
import { StockBadge } from '../shared'
import { useWms } from '../wms-provider'

export function ProductSheet({ productId, onClose }: { productId: number | null; onClose: () => void }) {
  const { productById, warehouseById, movements, openMovementDialog, can } = useWms()
  const product = productId ? productById(productId) : undefined
  const warehouse = product && warehouseById(product.warehouseId)
  const history = product ? movements.filter((m) => m.productId === product.id).slice(0, 5) : []

  return (
    <Sheet open={productId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        {product && (
          <>
            <SheetHeader>
              <p className="text-xs text-muted-foreground">{product.sku}</p>
              <SheetTitle className="font-heading text-xl">{product.name}</SheetTitle>
              <SheetDescription>
                {product.brand} · {product.store} · {product.category}
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-5 px-4 pb-6">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-secondary">
                <Image src={product.image} alt={product.name} fill sizes="448px" className="object-cover" />
                <StockBadge status={stockStatus(product)} className="absolute left-3 top-3" />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Physical', value: product.physical },
                  { label: 'Reserved', value: product.reserved },
                  { label: 'Available', value: Math.max(0, available(product)) },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl bg-secondary p-3">
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                    <p className="font-heading text-xl font-semibold tabular-nums">{s.value}</p>
                  </div>
                ))}
              </div>

              <dl className="grid grid-cols-2 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Warehouse</dt><dd className="text-right">{warehouse?.name}</dd>
                <dt className="text-muted-foreground">Bin location</dt><dd className="text-right font-medium">{product.binCode}</dd>
                <dt className="text-muted-foreground">Reorder point</dt><dd className="text-right tabular-nums">{product.reorderPoint} {product.uom}</dd>
                <dt className="text-muted-foreground">Reorder qty</dt><dd className="text-right tabular-nums">{product.reorderQuantity} {product.uom}</dd>
                <dt className="text-muted-foreground">Damaged</dt><dd className="text-right tabular-nums">{product.damaged}</dd>
                {can('cost:view') && (<><dt className="text-muted-foreground">Avg. cost</dt><dd className="text-right tabular-nums">{formatPeso(product.averageCost)}</dd></>)}
                <dt className="text-muted-foreground">ABC class</dt><dd className="text-right">{product.abc}</dd>
                {product.lotNumber && (<><dt className="text-muted-foreground">Lot</dt><dd className="text-right">{product.lotNumber}</dd></>)}
                {product.expiryDate && (<><dt className="text-muted-foreground">Expiry</dt><dd className="text-right">{formatDate(product.expiryDate)}</dd></>)}
              </dl>

              <div className="flex flex-col gap-2">
                <h3 className="text-sm">Recent movements</h3>
                {history.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No movements recorded yet.</p>
                ) : (
                  <ul className="flex flex-col">
                    {history.map((m) => (
                      <li key={m.id} className="flex items-center justify-between border-t border-border py-2 text-sm first:border-t-0">
                        <span>
                          {MOVEMENT_LABEL[m.type]}
                          <span className="block text-xs text-muted-foreground">{formatDateTime(m.createdAt)}</span>
                        </span>
                        <span className="tabular-nums text-muted-foreground">
                          {m.quantityBefore} → <span className="font-semibold text-foreground">{m.quantityAfter}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose()
                  openMovementDialog()
                }}
                className="h-11 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-brand-deep"
              >
                Record movement
              </button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
