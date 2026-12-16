import { cn } from '@/lib/utils'
import { STOCK_STATUS_LABEL } from '@/lib/wms/format'
import type { AlertPriority, StockStatus } from '@/lib/wms/types'

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="flex flex-col gap-1">
        <h1 className="text-balance text-3xl text-foreground md:text-4xl">{title}</h1>
        {description && <p className="text-pretty text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({
  title,
  action,
  className,
  children,
}: {
  title?: string
  action?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className={cn('flex flex-col gap-4 rounded-2xl border border-border bg-card p-5', className)}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3">
          {title && <h2 className="text-base text-foreground">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

const STATUS_STYLE: Record<StockStatus, string> = {
  IN_STOCK: 'bg-slate-ink text-primary-foreground',
  LOW_STOCK: 'bg-primary text-primary-foreground',
  OUT_OF_STOCK: 'bg-muted-foreground text-primary-foreground',
}

export function StockBadge({ status, className }: { status: StockStatus; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-1 text-[11px] font-semibold leading-none',
        STATUS_STYLE[status],
        className,
      )}
    >
      {STOCK_STATUS_LABEL[status]}
    </span>
  )
}

const PRIORITY_STYLE: Record<AlertPriority, string> = {
  CRITICAL: 'bg-destructive text-primary-foreground',
  HIGH: 'bg-primary text-primary-foreground',
  MEDIUM: 'bg-secondary text-secondary-foreground',
  LOW: 'border border-border text-muted-foreground',
}

export function PriorityBadge({ priority }: { priority: AlertPriority }) {
  return (
    <span className={cn('inline-flex rounded-md px-2 py-1 text-[11px] font-semibold leading-none', PRIORITY_STYLE[priority])}>
      {priority.charAt(0) + priority.slice(1).toLowerCase()}
    </span>
  )
}

export function Pill({ children, tone = 'muted' }: { children: React.ReactNode; tone?: 'muted' | 'brand' | 'ink' | 'outline' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium leading-none',
        tone === 'muted' && 'bg-secondary text-secondary-foreground',
        tone === 'brand' && 'bg-primary/15 text-brand-deep',
        tone === 'ink' && 'bg-slate-ink text-primary-foreground',
        tone === 'outline' && 'border border-border text-muted-foreground',
      )}
    >
      {children}
    </span>
  )
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-xl border border-border bg-card p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
            value === o.value ? 'bg-secondary font-semibold text-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
