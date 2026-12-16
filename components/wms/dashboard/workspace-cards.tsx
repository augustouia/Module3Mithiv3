import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { NAV_ITEMS } from '../nav-items'

export function WorkspaceCards() {
  const modules = NAV_ITEMS.slice(1)
  return (
    <section className="flex flex-col gap-4" aria-labelledby="workspaces-heading">
      <h2 id="workspaces-heading" className="text-xl">Workspaces</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {modules.map((m, i) => (
          <Link
            key={m.href}
            href={m.href}
            className="group flex min-h-44 flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary"
          >
            <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-xs font-semibold tabular-nums">
              {String(i + 2).padStart(2, '0')}
            </span>
            <span className="font-heading text-base font-semibold">{m.label}</span>
            <span className="text-xs leading-relaxed text-muted-foreground">{m.description}</span>
            <span className="mt-auto flex items-center justify-between text-sm">
              Open workspace
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}
