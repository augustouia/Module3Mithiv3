'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Lock } from 'lucide-react'
import { MOVEMENT_LABEL, movementDirection, relativeFromNow } from '@/lib/wms/format'
import { Panel, PriorityBadge } from '../shared'
import { useWms } from '../wms-provider'

export const DIRECTION_ICON = {
  in: ArrowDownLeft,
  out: ArrowUpRight,
  reservation: Lock,
  internal: ArrowLeftRight,
}

export function RecentMovements() {
  const { movements, productById } = useWms()
  return (
    <Panel
      title="Recent movements"
      className="lg:col-span-3"
      action={<Link href="/movements" className="text-sm font-semibold text-brand-deep hover:underline">View ledger</Link>}
    >
      <ul className="flex flex-col">
        {movements.slice(0, 6).map((m) => {
          const product = productById(m.productId)
          const dir = movementDirection(m.type)
          const Icon = DIRECTION_ICON[dir]
          return (
            <li key={m.id} className="flex items-center gap-3 border-t border-border py-3 first:border-t-0 first:pt-0">
              <span className={dir === 'in' ? 'flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-brand-deep' : 'flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground'}>
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{product?.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {MOVEMENT_LABEL[m.type]} · {m.referenceNumber ?? m.reference}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold tabular-nums">
                  {m.quantityDelta > 0 ? '+' : ''}
                  {m.quantityDelta === 0 ? '±0' : m.quantityDelta}
                </p>
                <p className="text-xs text-muted-foreground">{relativeFromNow(m.createdAt)}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

export function AlertsPreview() {
  const { alerts, productById } = useWms()
  const active = alerts.filter((a) => a.status === 'ACTIVE')
  return (
    <Panel
      title="Needs restocking"
      className="lg:col-span-2"
      action={<Link href="/alerts" className="text-sm font-semibold text-brand-deep hover:underline">All alerts</Link>}
    >
      {active.length === 0 ? (
        <p className="text-sm text-muted-foreground">All stock is above reorder points.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {active.map((a) => {
            const p = productById(a.productId)
            if (!p) return null
            const pct = Math.min(100, Math.round((a.available / a.reorderPoint) * 100))
            return (
              <li key={a.id} className="flex items-center gap-3 rounded-xl bg-background p-3">
                <Image src={p.image} alt="" width={44} height={44} className="size-11 rounded-lg bg-secondary object-cover" />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <PriorityBadge priority={a.priority} />
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {a.available} available · reorder at {a.reorderPoint}
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
