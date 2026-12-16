'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { MOVEMENT_LABEL, available } from '@/lib/wms/format'
import { MOVEMENT_GROUPS, ROLE_LABEL, allowedMovementTypes } from '@/lib/wms/permissions'
import type { MovementType } from '@/lib/wms/types'
import { useWms } from '../wms-provider'

const fieldClass =
  'h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40'

const NEEDS_BIN: MovementType[] = ['BIN_TRANSFER', 'QUARANTINE_MOVE']

function MovementForm() {
  const { user, movementPreset, setMovementDialogOpen, products, recordMovement, warehouseById } = useWms()
  const allowed = allowedMovementTypes(user.role)
  const [type, setType] = useState<MovementType>(
    movementPreset && allowed.includes(movementPreset) ? movementPreset : allowed[0],
  )
  const [productId, setProductId] = useState(products[0].id)
  const [quantity, setQuantity] = useState('')
  const [reference, setReference] = useState('')
  const [toBin, setToBin] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const product = products.find((p) => p.id === productId)

  return (
    <>
      <form
        id="movement-form"
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault()
          if (submitting) return
          setSubmitting(true)
          const result = await recordMovement({
            type,
            productId,
            quantity: Number(quantity),
            referenceNumber: reference.trim().slice(0, 60),
            toBin: toBin.trim().toUpperCase().slice(0, 30),
            notes: notes.trim().slice(0, 500),
          })
          setSubmitting(false)
          if (result) return setError(result)
          setMovementDialogOpen(false)
        }}
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="mv-type" className="text-sm font-medium">Movement type</label>
          <select id="mv-type" className={fieldClass} value={type} onChange={(e) => setType(e.target.value as MovementType)}>
            {MOVEMENT_GROUPS[user.role].map((g) => (
              <optgroup key={g.group} label={g.group}>
                {g.types.map((t) => (
                  <option key={t} value={t}>{MOVEMENT_LABEL[t]}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="mv-product" className="text-sm font-medium">Product</label>
          <select id="mv-product" className={fieldClass} value={productId} onChange={(e) => setProductId(Number(e.target.value))}>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.sku} · {p.name}</option>
            ))}
          </select>
          {product && (
            <p className="text-xs text-muted-foreground">
              {warehouseById(product.warehouseId)?.name} · Bin {product.binCode} · {available(product)} {product.uom} available
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="mv-qty" className="text-sm font-medium">Quantity</label>
            <input
              id="mv-qty"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              required
              className={fieldClass}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </div>
          {NEEDS_BIN.includes(type) ? (
            <div className="flex flex-col gap-2">
              <label htmlFor="mv-bin" className="text-sm font-medium">Destination bin</label>
              <input id="mv-bin" required placeholder="A-01-02-03" className={fieldClass} value={toBin} onChange={(e) => setToBin(e.target.value)} />
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <label htmlFor="mv-ref" className="text-sm font-medium">Reference no.</label>
              <input id="mv-ref" placeholder={type.startsWith('ADJUSTMENT') ? 'ADJ-0088' : 'PO-2026-0320'} className={fieldClass} value={reference} onChange={(e) => setReference(e.target.value)} />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="mv-notes" className="text-sm font-medium">Notes</label>
          <textarea
            id="mv-notes"
            rows={2}
            className="w-full rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
        )}
      </form>

      <DialogFooter>
        <Button variant="outline" className="h-10 rounded-xl px-4" onClick={() => setMovementDialogOpen(false)}>
          Cancel
        </Button>
        <Button type="submit" form="movement-form" disabled={submitting} className="h-10 rounded-xl px-4 font-semibold">
          Save movement
        </Button>
      </DialogFooter>
    </>
  )
}

export function RecordMovementDialog() {
  const { user, can, movementDialogOpen, setMovementDialogOpen } = useWms()
  if (!can('movement:record')) return null
  const isWarehouse = user.role === 'WAREHOUSE_PERSONNEL'

  return (
    <Dialog open={movementDialogOpen} onOpenChange={setMovementDialogOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading text-lg">
            {isWarehouse ? 'Record floor movement' : 'Record stock adjustment'}
          </DialogTitle>
          <DialogDescription>
            {`As ${ROLE_LABEL[user.role]}, you can record ${isWarehouse ? 'receipts, picks and bin moves' : 'count adjustments and quarantine moves'}. Every entry is written to the ledger under your name.`}
          </DialogDescription>
        </DialogHeader>
        {movementDialogOpen && <MovementForm />}
      </DialogContent>
    </Dialog>
  )
}
