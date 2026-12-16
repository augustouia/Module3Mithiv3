'use client'

import { Check, Lock } from 'lucide-react'
import { ALL_PERMISSIONS, PERMISSION_LABEL, ROLE_LABEL } from '@/lib/wms/permissions'
import { Panel } from '../shared'
import { useWms } from '../wms-provider'

export function RolePermissions() {
  const { user, can } = useWms()
  return (
    <Panel
      title={`${ROLE_LABEL[user.role]} access`}
      action={<span className="text-xs text-muted-foreground">Scope: {user.assignedWarehouse}</span>}
    >
      <ul className="grid gap-2 sm:grid-cols-2">
        {ALL_PERMISSIONS.map((p) => {
          const allowed = can(p)
          return (
            <li
              key={p}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${allowed ? 'bg-secondary text-secondary-foreground' : 'text-muted-foreground'}`}
            >
              {allowed ? <Check className="size-4 text-primary" aria-hidden="true" /> : <Lock className="size-4" aria-hidden="true" />}
              <span>{PERMISSION_LABEL[p]}</span>
              <span className="sr-only">{allowed ? '(allowed)' : '(not allowed)'}</span>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
