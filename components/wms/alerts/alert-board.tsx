'use client'

import Image from 'next/image'
import { useState } from 'react'
import { formatDateTime, humanize } from '@/lib/wms/format'
import type { AlertStatus } from '@/lib/wms/types'
import { PageHeader, Pill, PriorityBadge, SegmentedControl } from '../shared'
import { useWms } from '../wms-provider'

const ORDER = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }

export function AlertBoard() {
  const { alerts, productById, warehouseById, setAlertStatus, openMovementDialog, can, user } = useWms()
  const [status, setStatus] = useState<AlertStatus>('ACTIVE')
  const rows = alerts.filter((a) => a.status === status).sort((a, b) => ORDER[a.priority] - ORDER[b.priority])
  const count = (s: AlertStatus) => alerts.filter((a) => a.status === s).length

  return (
    <>
      <PageHeader title="Low Stock Alerts" description="Products whose available quantity has dropped to or below the reorder point." />
      <SegmentedControl
        label="Alert status"
        value={status}
        onChange={setStatus}
        options={(['ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'] as AlertStatus[]).map((s) => ({
          value: s,
          label: `${humanize(s)} (${count(s)})`,
        }))}
      />
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
          Nothing to show — stock is healthy.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((a) => {
            const p = productById(a.productId)
            if (!p) return null
            const pct = Math.min(100, Math.round((a.available / a.reorderPoint) * 100))
            return (
              <article key={a.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
                <div className="flex items-start gap-3">
                  <Image src={p.image} alt="" width={56} height={56} className="size-14 rounded-xl bg-secondary object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs text-muted-foreground">{a.reference}</p>
                      <PriorityBadge priority={a.priority} />
                    </div>
                    <h2 className="truncate text-base">{p.name}</h2>
                    <p className="text-xs text-muted-foreground">{p.sku} · {warehouseById(a.warehouseId)?.name}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Available vs reorder point</span>
                    <span className="font-semibold tabular-nums">{a.available} / {a.reorderPoint}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Raised {formatDateTime(a.createdAt)}</span>
                    <Pill tone="outline">Reorder {p.reorderQuantity} {p.uom}</Pill>
                  </div>
                </div>
                {a.status !== 'RESOLVED' && (
                  <div className="mt-auto flex gap-2">
                    {a.status === 'ACTIVE' && can('alert:acknowledge') && (
                      <button
                        type="button"
                        onClick={() => setAlertStatus(a.id, 'ACKNOWLEDGED')}
                        className="h-10 flex-1 rounded-xl border border-border text-sm font-semibold hover:bg-secondary"
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openMovementDialog(user.role === 'WAREHOUSE_PERSONNEL' ? 'STOCK_IN_RECEIPT' : 'ADJUSTMENT_FOUND')}
                      className="h-10 flex-1 rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-brand-deep"
                    >
                      Receive stock
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </>
  )
}
