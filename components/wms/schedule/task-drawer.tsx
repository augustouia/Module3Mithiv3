"use client"

import { useEffect, useRef } from "react"
import { CalendarClock, Check, X } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  TASK_TYPES,
  dayName,
  formatHour,
  formatShortDate,
  parseISODate,
  qtyLabel,
  statusOf,
  type ScheduleTask,
} from "@/lib/wms/schedule"
import { TYPE_STYLE, btn } from "./schedule-ui"

type TaskDrawerProps = {
  task: ScheduleTask | undefined
  onClose: () => void
  onComplete: (id: string) => void
  onPushDay: (id: string) => void
}

export function TaskDrawer({ task, onClose, onComplete, onPushDay }: TaskDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const open = Boolean(task)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, onClose])

  const date = task ? parseISODate(task.date) : null
  const rows: [string, string][] = task
    ? [
        ["Status", statusOf(task)],
        ["Reference", task.reference],
        ["Location", task.location],
        ["Quantity", qtyLabel(task) || "\u2014"],
        ["Assigned to", task.assignee],
      ]
    : []

  return (
    <>
      <div
        aria-hidden
        onClick={onClose}
        className={cn("fixed inset-0 z-40 bg-mithi-navy/45 transition-opacity", open ? "opacity-100" : "pointer-events-none opacity-0")}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        aria-hidden={!open}
        inert={!open}
        className={cn(
          "fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-mithi-white transition-transform duration-200",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        {task && date && (
          <>
            <div className="flex flex-col gap-2.5 border-b border-mithi-line p-6">
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide",
                    TYPE_STYLE[task.type].tone,
                  )}
                >
                  <span className={cn("size-2 rounded-full", TYPE_STYLE[task.type].dot)} />
                  {TASK_TYPES[task.type].label}
                </span>
                <button ref={closeRef} type="button" onClick={onClose} aria-label="Close details" className={btn.icon}>
                  <X className="size-4" aria-hidden />
                </button>
              </div>
              <h3 id="drawer-title" className="font-heading text-xl font-semibold leading-snug">
                {task.title}
              </h3>
              <span className="text-mithi-slate">
                {dayName(date)}, {formatShortDate(date)} · {formatHour(task.start)} – {formatHour(task.start + task.duration)}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-3.5 overflow-auto p-6">
              {rows.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-mithi-line pb-3">
                  <span className="text-mithi-gray">{k}</span>
                  <span className="text-right font-medium">{v}</span>
                </div>
              ))}
              <p className="text-[13px] leading-relaxed text-mithi-slate">{TASK_TYPES[task.type].guidance}</p>
              {!task.done && (
                <p className="rounded-xl bg-mithi-sand px-3 py-2.5 text-xs leading-relaxed text-mithi-slate">
                  Tip: drag this card on the calendar to reschedule it.
                </p>
              )}
            </div>
            <div className="flex gap-2.5 border-t border-mithi-line px-6 py-5">
              <button type="button" onClick={() => onPushDay(task.id)} className={cn(btn.base, btn.outline, "flex-1")}>
                <CalendarClock className="size-4" aria-hidden />
                Push 1 day
              </button>
              <button
                type="button"
                disabled={task.done}
                onClick={() => onComplete(task.id)}
                className={cn(btn.base, btn.brand, "flex-1")}
              >
                <Check className="size-4" aria-hidden />
                Mark complete
              </button>
            </div>
          </>
        )}
      </aside>
    </>
  )
}
