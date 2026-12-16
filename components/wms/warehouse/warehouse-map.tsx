'use client'

import { useState } from 'react'
import { Lightbulb, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import { BIN_TYPE_LABEL } from '@/lib/wms/format'
import type { StorageBin } from '@/lib/wms/types'
import { PageHeader, Panel, Pill, SegmentedControl } from '../shared'
import { useWms } from '../wms-provider'

type Metric = 'occupancy' | 'volume' | 'items'

const level = (occ: number) => (occ <= 60 ? 'low' : occ <= 85 ? 'mid' : 'high')
const TILE_STYLE = {
  low: 'bg-secondary',
  mid: 'bg-primary',
  high: 'bg-slate-ink',
} as const

const LEGEND = [
  { key: 'low', label: '0–60%' },
  { key: 'mid', label: '61–85%' },
  { key: 'high', label: '86–100%' },
] as const

function metricValue(bin: StorageBin, metric: Metric) {
  if (metric === 'volume') return `${bin.volumeM3} m³`
  if (metric === 'items') return `${bin.itemCount}`
  return `${bin.occupancy}%`
}

function BinTile({ bin, metric }: { bin: StorageBin; metric: Metric }) {
  const lvl = level(bin.occupancy)
  const status = lvl === 'high' ? 'Near full' : lvl === 'mid' ? 'Busy' : 'Normal'
  return (
    <div className="group relative">
      <button
        type="button"
        className={cn(
          'flex aspect-square w-full items-center justify-center rounded-xl p-1.5 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
          TILE_STYLE[lvl],
          lvl === 'low' && 'ring-1 ring-border ring-inset',
        )}
        aria-label={`Bin ${bin.code}, ${bin.occupancy}% occupied, ${bin.volumeM3} cubic meters, ${bin.itemCount} items, ${status}`}
      >
        <span className="flex size-full flex-col items-center justify-center rounded-lg bg-card">
          <span className="text-xs font-semibold text-foreground">{bin.label}</span>
          <span className="text-[10px] tabular-nums text-muted-foreground">{metricValue(bin, metric)}</span>
        </span>
      </button>
      <div
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 hidden w-44 -translate-x-1/2 rounded-xl bg-slate-ink p-3 text-xs text-primary-foreground shadow-lg group-focus-within:block group-hover:block"
      >
        <dl className="grid grid-cols-2 gap-y-1">
          <dt className="text-sidebar-muted">Bin</dt><dd className="text-right font-medium">{bin.code}</dd>
          <dt className="text-sidebar-muted">Occupancy</dt><dd className="text-right font-medium">{bin.occupancy}%</dd>
          <dt className="text-sidebar-muted">Volume</dt><dd className="text-right font-medium">{bin.volumeM3} m³</dd>
          <dt className="text-sidebar-muted">Items</dt><dd className="text-right font-medium">{bin.itemCount}</dd>
          <dt className="text-sidebar-muted">Status</dt><dd className="text-right font-medium">{status}</dd>
        </dl>
      </div>
    </div>
  )
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
      {LEGEND.map((l) => (
        <span key={l.key} className="flex items-center gap-1.5">
          <span className={cn('size-2.5 rounded-sm', TILE_STYLE[l.key], l.key === 'low' && 'ring-1 ring-border')} />
          {l.label}
        </span>
      ))}
    </div>
  )
}

export function WarehouseMap() {
  const { warehouses, bins } = useWms()
  const [warehouseId, setWarehouseId] = useState(warehouses[0].id)
  const [metric, setMetric] = useState<Metric>('occupancy')

  const warehouse = warehouses.find((w) => w.id === warehouseId)!
  const whBins = bins.filter((b) => b.warehouseId === warehouseId)
  const zones = [...new Set(whBins.map((b) => b.zone))].map((zone) => {
    const zBins = whBins.filter((b) => b.zone === zone)
    return {
      zone,
      type: zBins[0].type,
      bins: zBins,
      avg: Math.round(zBins.reduce((s, b) => s + b.occupancy, 0) / zBins.length),
    }
  })
  const overall = Math.round(whBins.reduce((s, b) => s + b.occupancy, 0) / whBins.length)
  const hot = zones.filter((z) => z.avg > 70).sort((a, b) => b.avg - a.avg)
  const cool = [...zones].sort((a, b) => a.avg - b.avg)[0]

  return (
    <>
      <PageHeader
        title="Warehouse Map Overview"
        description={`${warehouse.code} · ${warehouse.city}, ${warehouse.province} · ${warehouse.capacityPallets.toLocaleString('en-PH')} pallet capacity`}
        actions={
          <SegmentedControl
            label="Warehouse"
            value={String(warehouseId)}
            onChange={(v) => setWarehouseId(Number(v))}
            options={warehouses.map((w) => ({ value: String(w.id), label: w.name }))}
          />
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="Tile metric"
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'occupancy', label: 'Occupancy %' },
            { value: 'volume', label: 'Volume (m³)' },
            { value: 'items', label: 'Item count' },
          ]}
        />
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5" aria-hidden="true" />
          Manager: {warehouse.contactName}
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          {zones.map((z) => (
            <Panel key={z.zone}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <h2 className="text-base">Zone {z.zone}</h2>
                  <Pill>{BIN_TYPE_LABEL[z.type]}</Pill>
                  <span className="text-xs tabular-nums text-muted-foreground">avg {z.avg}%</span>
                </div>
                <Legend />
              </div>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-9 sm:gap-3">
                {z.bins.map((b) => (
                  <BinTile key={b.id} bin={b} metric={metric} />
                ))}
              </div>
            </Panel>
          ))}
        </div>

        <div className="flex flex-col gap-4">
          <Panel title="Overall utilization">
            <div>
              <p className="font-heading text-4xl font-semibold tabular-nums">{overall}%</p>
              <p className="text-xs text-muted-foreground">{hot.length} zones above 70% capacity</p>
            </div>
            <div className="flex h-56 items-end gap-3" role="img" aria-label={zones.map((z) => `Zone ${z.zone} ${z.avg}%`).join(', ')}>
              {zones.map((z) => (
                <div key={z.zone} className="flex h-full flex-1 flex-col items-center gap-2">
                  <div className="flex w-full flex-1 flex-col justify-end rounded-lg bg-background">
                    <div
                      className={cn('w-full rounded-lg border-t-4', z.avg > 85 ? 'border-slate-ink bg-slate-ink/10' : z.avg > 60 ? 'border-primary bg-primary/15' : 'border-muted-foreground bg-secondary')}
                      style={{ height: `${z.avg}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">Zone {z.zone}</span>
                </div>
              ))}
            </div>
            <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
              {hot.length > 0
                ? `Zone ${hot.map((z) => z.zone).join(' and ')} ${hot.length > 1 ? 'are' : 'is'} approaching capacity. Consider bin transfers or replenishment scheduling.`
                : 'All zones have healthy headroom.'}
            </p>
          </Panel>

          <section className="flex flex-col gap-2 rounded-2xl border border-primary/40 bg-primary/10 p-5">
            <h2 className="flex items-center gap-2 text-sm text-brand-deep">
              <Lightbulb className="size-4" aria-hidden="true" />
              Slotting insight
            </h2>
            <p className="text-pretty text-sm leading-relaxed text-foreground">
              {hot[0]
                ? `Zone ${hot[0].zone} averages ${hot[0].avg}%. Relocate slow-moving C-class SKUs to Zone ${cool.zone} (${cool.avg}%) to free picking faces.`
                : `Zone ${cool.zone} has the most free space at ${cool.avg}% — a good target for inbound receipts.`}
            </p>
          </section>
        </div>
      </div>
    </>
  )
}
