'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LifeBuoy, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ROLE_LABEL, SUPPORT_URL } from '@/lib/wms/permissions'
import { navSectionsFor } from './nav-items'
import { useWms } from './wms-provider'

export function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="flex size-11 items-center justify-center rounded-full bg-sidebar-primary font-display text-xl font-extrabold italic text-sidebar-primary-foreground"
      >
        M
      </span>
      <span className="flex flex-col leading-tight">
        <span className="font-display text-xl font-extrabold text-sidebar-foreground">Mithi</span>
        <span className="text-[10px] font-medium tracking-[0.2em] text-sidebar-muted">WAREHOUSE</span>
      </span>
    </div>
  )
}

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const { alerts, user, can, openMovementDialog } = useWms()
  const isWarehouse = user.role === 'WAREHOUSE_PERSONNEL'
  const activeAlerts = alerts.filter((a) => a.status === 'ACTIVE').length
  let index = 0

  return (
    <div className="flex h-full flex-col bg-sidebar px-4 py-6 text-sidebar-foreground">
      <div className="px-2">
        <BrandMark />
      </div>

      <p className="mt-5 px-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sidebar-muted">
        {isWarehouse ? 'Floor workspace' : 'Inventory control'} · {ROLE_LABEL[user.role]}
      </p>

      {can('movement:record') && (
      <button
        type="button"
        onClick={() => {
          openMovementDialog()
          onNavigate?.()
        }}
        className="mt-3 flex h-11 items-center justify-center gap-2 rounded-full bg-sidebar-primary px-4 text-sm font-semibold text-sidebar-primary-foreground transition-colors hover:bg-brand-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sidebar-accent"
      >
        <Plus className="size-4" aria-hidden="true" />
        {isWarehouse ? 'Record Floor Movement' : 'Record Adjustment'}
      </button>
      )}

      <div className="my-6 h-px bg-sidebar-border" />

      <nav aria-label="Main" className="flex flex-1 flex-col gap-6 overflow-y-auto">
        {navSectionsFor(user.role).map((section) => (
          <div key={section.label} className="flex flex-col gap-1">
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-sidebar-muted">
              {section.label}
            </p>
            {section.items.map((item) => {
              index += 1
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'relative flex items-center gap-4 rounded-xl px-3 py-3 text-sm font-medium transition-colors',
                    active
                      ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground'
                      : 'text-sidebar-foreground hover:bg-sidebar-border',
                  )}
                >
                  {active && (
                    <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-full bg-sidebar-primary" />
                  )}
                  <span className={cn('w-5 text-xs tabular-nums', active ? 'text-sidebar-accent-foreground' : 'text-sidebar-muted')}>
                    {String(index).padStart(2, '0')}
                  </span>
                  <span className="flex-1">{item.label}</span>
                  {item.href === '/alerts' && activeAlerts > 0 && (
                    <span className="rounded-full bg-sidebar-primary px-2 py-0.5 text-[11px] font-semibold text-sidebar-primary-foreground">
                      {activeAlerts}
                      <span className="sr-only"> active alerts</span>
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      <a
        href={SUPPORT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-border"
      >
        <LifeBuoy className="size-4 text-sidebar-muted" aria-hidden="true" />
        <span className="flex-1">Customer Support</span>
        <span className="sr-only">(opens in a new tab)</span>
      </a>

      <p className="mt-4 px-2 font-heading text-base font-bold text-sidebar-foreground">Tara na, Sis!</p>
    </div>
  )
}
