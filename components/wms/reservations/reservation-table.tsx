'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { NOW, humanize, relativeFromNow } from '@/lib/wms/format'
import type { ReservationStatus } from '@/lib/wms/types'
import { PageHeader, Pill, SegmentedControl } from '../shared'
import { useWms } from '../wms-provider'

const OPEN: ReservationStatus[] = ['ACTIVE', 'PARTIAL', 'PENDING']

export function ReservationTable() {
  const { reservations, productById, warehouseById, commitReservation, releaseReservation } = useWms()
  const [view, setView] = useState<'open' | 'closed'>('open')
  const rows = reservations.filter((r) => (view === 'open' ? OPEN.includes(r.status) : !OPEN.includes(r.status)))
  const openRows = reservations.filter((r) => OPEN.includes(r.status))
  const heldUnits = openRows.reduce((s, r) => s + r.reserved, 0)
  const expiringSoon = openRows.filter((r) => new Date(r.expiresAt).getTime() - NOW.getTime() < 3600000).length

  return (
    <>
      <PageHeader title="Reservations" description="Stock held for carts, orders and quotes. Commit to deduct stock, or release to return it." />
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Open holds', value: openRows.length },
          { label: 'Units held', value: heldUnits },
          { label: 'Expiring within 1h', value: expiringSoon, brand: true },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">{s.label}</p>
            <p className={cn('font-heading text-3xl font-semibold tabular-nums', s.brand && 'text-brand-deep')}>{s.value}</p>
          </div>
        ))}
      </div>
      <SegmentedControl
        label="Reservation view"
        value={view}
        onChange={setView}
        options={[
          { value: 'open', label: 'Open' },
          { value: 'closed', label: 'Closed' },
        ]}
      />
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="bg-secondary text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Reservation</th>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 text-right font-medium">Reserved / Requested</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Expires</th>
              <th className="px-4 py-3 text-right font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const p = productById(r.productId)
              const open = OPEN.includes(r.status)
              const urgent = open && new Date(r.expiresAt).getTime() - NOW.getTime() < 3600000
              return (
                <tr key={r.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <p className="font-medium">{r.reference}</p>
                    <p className="text-xs text-muted-foreground">{humanize(r.referenceType)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium">{p?.name}</p>
                    <p className="text-xs text-muted-foreground">{p?.sku} · {warehouseById(r.warehouseId)?.code}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">
                    <span className="font-semibold">{r.reserved}</span>
                    <span className="text-muted-foreground"> / {r.requested}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Pill tone={r.status === 'ACTIVE' ? 'ink' : r.status === 'PARTIAL' ? 'brand' : 'muted'}>{humanize(r.status)}</Pill>
                  </td>
                  <td className={cn('px-4 py-3 text-sm', urgent ? 'font-semibold text-brand-deep' : 'text-muted-foreground')}>
                    {relativeFromNow(r.expiresAt)}
                  </td>
                  <td className="px-4 py-3">
                    {open && (
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => releaseReservation(r.id)}
                          className="h-9 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-secondary"
                        >
                          Release
                        </button>
                        <button
                          type="button"
                          onClick={() => commitReservation(r.id)}
                          className="h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-brand-deep"
                        >
                          Commit
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No reservations here.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
