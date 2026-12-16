'use client'

import { useState } from 'react'
import { FileSpreadsheet } from 'lucide-react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatPeso, formatPesoCompact, stockStatus } from '@/lib/wms/format'
import { exportInventoryReport } from '@/lib/wms/export-inventory'
import { PageHeader, Panel, StockBadge } from '../shared'
import { useWms } from '../wms-provider'

const PIE_COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)']

export function ReportsView() {
  const { products, warehouses, can, user } = useWms()
  const [exporting, setExporting] = useState(false)
  const value = (p: (typeof products)[number]) => p.physical * p.averageCost
  const total = products.reduce((s, p) => s + value(p), 0)

  const byCategory = Object.entries(
    products.reduce<Record<string, number>>((acc, p) => {
      acc[p.category] = (acc[p.category] ?? 0) + value(p)
      return acc
    }, {}),
  )
    .map(([name, v]) => ({ name, value: Math.round(v) }))
    .sort((a, b) => b.value - a.value)

  const byWarehouse = warehouses.map((w) => {
    const items = products.filter((p) => p.warehouseId === w.id)
    return { ...w, value: items.reduce((s, p) => s + value(p), 0), skus: items.length, units: items.reduce((s, p) => s + p.physical, 0) }
  })

  const abc = (['A', 'B', 'C'] as const).map((cls) => {
    const items = products.filter((p) => p.abc === cls)
    const v = items.reduce((s, p) => s + value(p), 0)
    return { cls, skus: items.length, value: v, share: total ? Math.round((v / total) * 100) : 0 }
  })

  return (
    <>
      <PageHeader
        title="Inventory Reports"
        description="Stock valuation, ABC classification and warehouse breakdown."
        actions={
          can('report:export') && (
            <button
              type="button"
              disabled={exporting}
              onClick={async () => {
                setExporting(true)
                try {
                  await exportInventoryReport(products, warehouses, user.name)
                } finally {
                  setExporting(false)
                }
              }}
              className="flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-brand-deep disabled:opacity-60"
            >
              <FileSpreadsheet className="size-4" aria-hidden="true" />
              {exporting ? 'Preparing…' : 'Export to Excel'}
            </button>
          )
        }
      />
      <div className="grid gap-4 lg:grid-cols-5">
        <Panel title="Valuation by category" className="lg:col-span-2">
          <p className="font-heading text-3xl font-semibold tabular-nums">{formatPesoCompact(total)}</p>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2} stroke="none">
                  {byCategory.map((c, i) => (
                    <Cell key={c.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatPeso(Number(v ?? 0))} contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="flex flex-col gap-2 text-sm">
            {byCategory.map((c, i) => (
              <li key={c.name} className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="size-2.5 rounded-sm" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} aria-hidden="true" />
                  {c.name}
                </span>
                <span className="tabular-nums text-muted-foreground">{formatPesoCompact(c.value)}</span>
              </li>
            ))}
          </ul>
        </Panel>

        <div className="flex flex-col gap-4 lg:col-span-3">
          <Panel title="ABC classification">
            <div className="grid gap-3 sm:grid-cols-3">
              {abc.map((a) => (
                <div key={a.cls} className={a.cls === 'A' ? 'rounded-xl bg-slate-ink p-4 text-primary-foreground' : 'rounded-xl bg-secondary p-4'}>
                  <p className="font-display text-2xl font-bold">Class {a.cls}</p>
                  <p className="font-heading text-xl font-semibold tabular-nums">{a.share}%</p>
                  <p className={a.cls === 'A' ? 'text-xs text-sidebar-muted' : 'text-xs text-muted-foreground'}>
                    {a.skus} SKUs · {formatPesoCompact(a.value)}
                  </p>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="By warehouse">
            <ul className="flex flex-col">
              {byWarehouse.map((w) => (
                <li key={w.id} className="flex flex-col gap-2 border-t border-border py-3 first:border-t-0 first:pt-0">
                  <div className="flex items-center justify-between text-sm">
                    <span>
                      <span className="font-medium">{w.name}</span>
                      <span className="block text-xs text-muted-foreground">{w.code} · {w.skus} SKUs · {w.units} units</span>
                    </span>
                    <span className="font-semibold tabular-nums">{formatPesoCompact(w.value)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(w.value / total) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <Panel title="Stock valuation detail">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr>
                <th className="pb-3 font-medium">Product</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 text-right font-medium">On hand</th>
                <th className="pb-3 text-right font-medium">Avg. cost</th>
                <th className="pb-3 text-right font-medium">Value</th>
              </tr>
            </thead>
            <tbody>
              {[...products].sort((a, b) => value(b) - value(a)).map((p) => (
                <tr key={p.id} className="border-t border-border">
                  <td className="py-3">
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.sku} · Class {p.abc}</p>
                  </td>
                  <td className="py-3"><StockBadge status={stockStatus(p)} /></td>
                  <td className="py-3 text-right tabular-nums">{p.physical} {p.uom}</td>
                  <td className="py-3 text-right tabular-nums">{formatPeso(p.averageCost)}</td>
                  <td className="py-3 text-right font-semibold tabular-nums">{formatPeso(value(p))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  )
}
