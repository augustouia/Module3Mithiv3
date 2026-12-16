'use client'

import { ChevronDown, LifeBuoy, LogOut, ShieldCheck } from 'lucide-react'
import { signOut } from '@/app/actions/session'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ROLE_LABEL, SUPPORT_URL } from '@/lib/wms/permissions'
import { useWms } from './wms-provider'

export function UserMenu() {
  const { user } = useWms()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex items-center gap-3 rounded-xl p-1 pr-2 outline-none hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/40"
        aria-label={`Account menu for ${user.name}`}
      >
        <span className="flex size-11 items-center justify-center rounded-full bg-secondary font-heading font-bold">
          {user.name.charAt(0)}
        </span>
        <span className="hidden flex-col text-left leading-tight sm:flex">
          <span className="text-sm font-semibold">{user.name}</span>
          <span className="text-xs text-muted-foreground">{ROLE_LABEL[user.role]}</span>
        </span>
        <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
        <DropdownMenuLabel className="flex flex-col gap-0.5">
          <span className="text-sm font-semibold text-foreground">{user.name}</span>
          <span className="text-xs font-normal text-muted-foreground">{user.shift}</span>
        </DropdownMenuLabel>
        <DropdownMenuItem disabled>
          <ShieldCheck aria-hidden="true" />
          {ROLE_LABEL[user.role]} · {user.assignedWarehouse}
        </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<a href={SUPPORT_URL} target="_blank" rel="noopener noreferrer" />}>
          <LifeBuoy aria-hidden="true" />
          Customer Support
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => signOut()}>
          <LogOut aria-hidden="true" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
