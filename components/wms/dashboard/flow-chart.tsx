'use client'

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { weeklyFlow } from '@/lib/wms/data'
import { Panel } from '../shared'

export function FlowChart() {
  const inbound = weeklyFlow.reduce((s, d) => s + d.inbound, 0)
  const outbound = weeklyFlow.reduce((s, d) => s + d.outbound, 0)
  const turnover = (outbound / ((inbound + outbound) / 2)).toFixed(2)

  return (
    <Panel
      title="Stock flow · last 7 days"
      className="lg:col-span-3"
      action={
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-chart-1" />Inbound</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-chart-2" />Outbound</span>
        </div>
      }
    >
      <div className="flex flex-wrap gap-8">
        <div>
          <p className="text-xs text-muted-foreground">Units received</p>
          <p className="font-heading text-2xl font-semibold tabular-nums">{inbound}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Units shipped</p>
          <p className="font-heading text-2xl font-semibold tabular-nums">{outbound}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Flow ratio</p>
          <p className="font-heading text-2xl font-semibold tabular-nums">{turnover}x</p>
        </div>
      </div>
      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={weeklyFlow} barGap={4} margin={{ left: -20, right: 4, top: 8 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} />
            <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--muted-foreground)' }} />
            <Tooltip
              cursor={{ fill: 'var(--secondary)' }}
              contentStyle={{ borderRadius: 12, border: '1px solid var(--border)', fontSize: 12 }}
            />
            <Bar dataKey="inbound" name="Inbound" fill="var(--chart-1)" radius={[6, 6, 0, 0]} maxBarSize={22} />
            <Bar dataKey="outbound" name="Outbound" fill="var(--chart-2)" radius={[6, 6, 0, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  )
}
