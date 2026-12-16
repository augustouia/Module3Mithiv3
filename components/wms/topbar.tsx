'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Bell, Menu, Search } from 'lucide-react'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { SidebarNav } from './sidebar'
import { UserMenu } from './user-menu'
import { useWms } from './wms-provider'

export function Topbar() {
  const { alerts } = useWms()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [query, setQuery] = useState('')
  const lowCount = alerts.filter((a) => a.status === 'ACTIVE').length

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center gap-3 border-b border-border bg-card px-4 md:px-8">
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="flex size-10 items-center justify-center rounded-xl border border-border lg:hidden"
        aria-label="Open navigation"
      >
        <Menu className="size-5" aria-hidden="true" />
      </button>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 border-none p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarNav onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <form
        role="search"
        className="flex h-12 w-full max-w-xl items-center gap-3 rounded-xl border border-border bg-background px-2"
        onSubmit={(e) => {
          e.preventDefault()
          router.push(`/inventory${query ? `?q=${encodeURIComponent(query)}` : ''}`)
        }}
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Search className="size-4" aria-hidden="true" />
        </span>
        <label htmlFor="global-search" className="sr-only">
          Search SKU, product or bin
        </label>
        <input
          id="global-search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search SKU, product, or bin…"
          className="h-full w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </form>

      <div className="ml-auto flex items-center gap-3">
        <Link
          href="/alerts"
          className="hidden h-11 items-center gap-2 rounded-xl border border-border bg-background pl-3 pr-2 text-sm md:flex"
        >
          <Bell className="size-4" aria-hidden="true" />
          <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground">
            {lowCount} Low stock
          </span>
        </Link>
        <Link
          href="/alerts"
          aria-label={`${lowCount} low stock alerts`}
          className="flex size-11 items-center justify-center rounded-xl bg-secondary md:hidden"
        >
          <Bell className="size-4" aria-hidden="true" />
        </Link>
        <div className="hidden h-8 w-px bg-border sm:block" />
        <UserMenu />
      </div>
    </header>
  )
}
