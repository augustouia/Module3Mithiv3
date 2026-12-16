'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { BIN_TYPE_LABEL } from '@/lib/wms/format'
import { Panel } from '../shared'
import { useWms } from '../wms-provider'

const SEGMENT_COLORS = ['bg-chart-1', 'bg-chart-3', 'bg-chart-2', 'bg-chart-4', 'bg-primary/40', 'bg-slate-ink/40', 'bg-muted-foreground/40']

export function SpaceUtilization() {
  const { bins } = useWms()
  const totalCapacity = bins.length * 100
  const used = bins.reduce((s, b) => s + b.occupancy, 0)
  const usedPct = Math.round((used / totalCapacity) * 100)

  const byType = Object.entries(
    bins.reduce<Record<string, number>>((acc, b) => {
      acc[b.type] = (acc[b.type] ?? 0) + b.occupancy
      return acc
    }, {}),
  )
    .map(([type, occ]) => ({ type, pct: (occ / totalCapacity) * 100, share: Math.round((occ / used) * 100) }))
    .sort((a, b) => b.pct - a.pct)

  return (
    <Panel
      title="Space utilization"
      className="lg:col-span-2"
      action={
        <Link href="/warehouses" className="flex size-9 items-center justify-center rounded-full border border-border hover:bg-secondary" aria-label="Open warehouse map">
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </Link>
      }
    >
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Capacity used</p>
          <p className="font-heading text-3xl font-semibold tabular-nums">{usedPct}%</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Available space</p>
          <p className="font-heading text-3xl font-semibold tabular-nums text-brand-deep">{100 - usedPct}%</p>
        </div>
      </div>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-secondary" role="img" aria-label={`${usedPct}% of bin capacity used`}>
        {byType.map((t, i) => (
          <div key={t.type} className={SEGMENT_COLORS[i]} style={{ width: `${t.pct}%` }} />
        ))}
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th className="pb-2 font-medium">Bin type</th>
            <th className="pb-2 text-right font-medium">Share of used</th>
          </tr>
        </thead>
        <tbody>
          {byType.map((t, i) => (
            <tr key={t.type} className="border-t border-border">
              <td className="py-2">
                <span className="flex items-center gap-2">
                  <span className={`size-2.5 rounded-sm ${SEGMENT_COLORS[i]}`} aria-hidden="true" />
                  {BIN_TYPE_LABEL[t.type]}
                </span>
              </td>
              <td className="py-2 text-right tabular-nums">{t.share}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  )
}
