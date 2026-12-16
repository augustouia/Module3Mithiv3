'use client'

import { Boxes, Lock, PackageCheck, TriangleAlert } from 'lucide-react'
import { available, formatNumber, formatPesoCompact } from '@/lib/wms/format'
import { useWms } from '../wms-provider'

export function KpiGrid() {
  const { products, reservations, alerts, can } = useWms()
  const physical = products.reduce((s, p) => s + p.physical, 0)
  const avail = products.reduce((s, p) => s + Math.max(0, available(p)), 0)
  const reserved = products.reduce((s, p) => s + p.reserved, 0)
  const value = products.reduce((s, p) => s + p.physical * p.averageCost, 0)
  const activeHolds = reservations.filter((r) => r.status === 'ACTIVE' || r.status === 'PARTIAL').length
  const activeAlerts = alerts.filter((a) => a.status === 'ACTIVE')
  const critical = activeAlerts.filter((a) => a.priority === 'CRITICAL').length

  const kpis = [
    { label: 'Physical on hand', value: formatNumber(physical), note: can('cost:view') ? `${formatPesoCompact(value)} stock value` : `${products.length} SKUs on the floor`, icon: Boxes },
    { label: 'Available to sell', value: formatNumber(avail), note: `${Math.round((avail / physical) * 100)}% of physical`, icon: PackageCheck },
    { label: 'Reserved', value: formatNumber(reserved), note: `${activeHolds} active holds`, icon: Lock },
    { label: 'Low stock alerts', value: String(activeAlerts.length), note: `${critical} critical`, icon: TriangleAlert, emphasis: true },
  ]

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {kpis.map((k) => (
        <div key={k.label} className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className={k.emphasis ? 'flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground' : 'flex size-8 items-center justify-center rounded-lg bg-secondary text-foreground'}>
              <k.icon className="size-4" aria-hidden="true" />
            </span>
            {k.label}
          </div>
          <div className="flex items-end justify-between gap-2">
            <p className="font-heading text-4xl font-semibold tabular-nums text-foreground">{k.value}</p>
            <p className="pb-1 text-xs text-muted-foreground">{k.note}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
