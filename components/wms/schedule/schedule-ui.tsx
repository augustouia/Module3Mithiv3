import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, ClipboardCheck, Lock, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { TaskStatus, TaskType } from "@/lib/wms/schedule"

export const TYPE_STYLE: Record<TaskType, { tone: string; dot: string; icon: LucideIcon }> = {
  in: { tone: "bg-mithi-orange/15 text-mithi-bronze", dot: "bg-mithi-orange", icon: ArrowDownLeft },
  out: { tone: "bg-mithi-navy/12 text-mithi-navy", dot: "bg-mithi-navy", icon: ArrowUpRight },
  count: { tone: "bg-mithi-gray/12 text-mithi-slate", dot: "bg-mithi-gray", icon: ClipboardCheck },
  res: { tone: "bg-mithi-bronze/15 text-mithi-bronze", dot: "bg-mithi-bronze", icon: Lock },
  move: {
    tone: "bg-mithi-sand text-mithi-navy border border-dashed border-mithi-gray/40",
    dot: "bg-mithi-slate",
    icon: ArrowLeftRight,
  },
}

const STATUS_STYLE: Record<TaskStatus, string> = {
  Done: "bg-mithi-sand text-mithi-gray",
  "In progress": "bg-mithi-orange text-mithi-white",
  Upcoming: "bg-mithi-navy/12 text-mithi-navy",
  Overdue: "bg-mithi-bronze text-mithi-white",
}

export function StatusPill({ status }: { status: TaskStatus }) {
  return (
    <span className={cn("whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold", STATUS_STYLE[status])}>
      {status}
    </span>
  )
}

export function TypeIcon({ type, className }: { type: TaskType; className?: string }) {
  const { tone, icon: Icon } = TYPE_STYLE[type]
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center rounded-full", tone, className)}>
      <Icon className="size-4" aria-hidden />
    </span>
  )
}

export const btn = {
  base: "inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50",
  brand: "bg-mithi-orange text-mithi-white hover:bg-mithi-bronze",
  outline: "border border-mithi-line bg-mithi-white text-mithi-navy hover:bg-mithi-sand",
  ghost: "border border-mithi-white/25 text-mithi-white hover:bg-mithi-white/10",
  icon: "grid size-9 shrink-0 place-items-center rounded-full border border-mithi-line bg-mithi-white text-mithi-navy hover:bg-mithi-sand",
}

export const card = "rounded-2xl border border-mithi-line bg-mithi-white"
