'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { MOVEMENT_LABEL, formatDateTime, humanize, movementDirection, type MovementDirection } from '@/lib/wms/format'
import { DIRECTION_ICON } from '../dashboard/activity-panels'
import { PageHeader, SegmentedControl } from '../shared'
import { useWms } from '../wms-provider'

type Filter = 'all' | MovementDirection

export function MovementLedger() {
  const { movements, productById, warehouseById, openMovementDialog } = useWms()
  const [filter, setFilter] = useState<Filter>('all')
  const rows = movements.filter((m) => filter === 'all' || movementDirection(m.type) === filter)

  return (
    <>
      <PageHeader
        title="Stock Movements"
        description="Immutable ledger of every receipt, shipment, adjustment and transfer."
        actions={
          <button
            type="button"
            onClick={() => openMovementDialog()}
            className="flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-brand-deep"
          >
            <Plus className="size-4" aria-hidden="true" />
            Record movement
          </button>
        }
      />
      <SegmentedControl
        label="Movement direction"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'All' },
          { value: 'in', label: 'Stock in' },
          { value: 'out', label: 'Stock out' },
          { value: 'reservation', label: 'Reservations' },
          { value: 'internal', label: 'Internal' },
        ]}
      />
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[880px] text-sm">
          <thead className="bg-secondary text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Reference</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Bins</th>
              <th className="px-4 py-3 text-right font-medium">Before</th>
              <th className="px-4 py-3 text-right font-medium">Change</th>
              <th className="px-4 py-3 text-right font-medium">After</th>
              <th className="px-4 py-3 font-medium">By</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => {
              const p = productById(m.productId)
              const dir = movementDirection(m.type)
              const Icon = DIRECTION_ICON[dir]
              return (
                <tr key={m.id} className="border-t border-border align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium">{m.reference}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(m.createdAt)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2">
                      <Icon className={cn('size-4', dir === 'in' ? 'text-brand-deep' : 'text-muted-foreground')} aria-hidden="true" />
                      {MOVEMENT_LABEL[m.type]}
                    </span>
                    {m.referenceNumber && <p className="pl-6 text-xs text-muted-foreground">{m.referenceNumber}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{p?.name}</p>
                    <p className="text-xs text-muted-foreground">{p?.sku} · {warehouseById(m.warehouseId)?.code}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {m.fromBin || m.toBin ? `${m.fromBin ?? '—'} → ${m.toBin ?? '—'}` : '—'}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{m.quantityBefore}</td>
                  <td className={cn('px-4 py-3 text-right font-semibold tabular-nums', m.quantityDelta > 0 && 'text-brand-deep', m.quantityDelta < 0 && 'text-destructive')}>
                    {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta === 0 ? '±0' : m.quantityDelta}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{m.quantityAfter}</td>
                  <td className="px-4 py-3">
                    <p>{m.performedBy}</p>
                    <p className="text-xs text-muted-foreground">{humanize(m.role)}</p>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}
