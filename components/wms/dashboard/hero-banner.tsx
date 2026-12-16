'use client'

import Link from 'next/link'
import { ArrowRight, Plus } from 'lucide-react'
import { NOW, formatDate } from '@/lib/wms/format'
import { useWms } from '../wms-provider'

export function HeroBanner() {
  const { openMovementDialog, warehouses, user } = useWms()
  const isWarehouse = user.role === 'WAREHOUSE_PERSONNEL'
  return (
    <section className="relative overflow-hidden rounded-3xl bg-slate-ink px-6 py-8 text-primary-foreground md:px-10 md:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 top-1/2 hidden size-72 -translate-y-1/2 rounded-full border-[56px] border-primary md:block"
      />
      <div className="relative flex max-w-xl flex-col gap-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sidebar-muted">
          {isWarehouse ? 'Floor workspace' : 'Inventory control'} · {user.assignedWarehouse} · {formatDate(NOW)}
        </p>
        <h2 className="font-display text-4xl font-bold md:text-5xl">Tara na, {user.name.split(' ')[0]}!</h2>
        <p className="text-pretty leading-relaxed text-sidebar-muted">
          {isWarehouse
            ? 'Receive deliveries, pick orders and move stock between bins. Your floor tasks are below.'
            : `Reconcile counts, manage reservations and keep valuation accurate across ${warehouses.length} Mithi warehouses.`}
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={() => openMovementDialog(isWarehouse ? 'STOCK_IN_RECEIPT' : 'ADJUSTMENT_FOUND')}
            className="flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand-deep"
          >
            <Plus className="size-4" aria-hidden="true" />
            {isWarehouse ? 'Receive stock' : 'Record adjustment'}
          </button>
          <Link
            href={isWarehouse ? '/warehouses' : '/reports'}
            className="flex h-11 items-center gap-2 rounded-full border border-sidebar-border px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-sidebar-border"
          >
            {isWarehouse ? 'Open warehouse map' : 'Open reports'}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
