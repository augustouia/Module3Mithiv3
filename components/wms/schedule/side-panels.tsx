import { CalendarPlus, Truck } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  RESTOCK_ALERTS,
  SCHEDULE_NOW,
  dayName,
  formatHour,
  formatShortDate,
  parseISODate,
  taskStartsAt,
  toISODate,
  type ScheduleTask,
} from "@/lib/wms/schedule"
import { TaskRow } from "./agenda-list"
import { btn, card } from "./schedule-ui"

export function TodayPanel({ tasks, onOpen }: { tasks: ScheduleTask[]; onOpen: (id: string) => void }) {
  const todayIso = toISODate(SCHEDULE_NOW)
  const items = tasks.filter((t) => t.date === todayIso).sort((a, b) => a.start - b.start)
  const open = items.filter((t) => !t.done).length

  return (
    <section aria-labelledby="today-title" className={cn(card, "flex flex-col gap-2 p-5")}>
      <div className="flex items-center justify-between">
        <h3 id="today-title" className="font-heading text-base font-semibold">
          Today · {dayName(SCHEDULE_NOW)}, {formatShortDate(SCHEDULE_NOW)}
        </h3>
        <span className="text-[13px] font-semibold text-mithi-bronze">{open} open</span>
      </div>
      <div className="flex flex-col">
        {items.map((t) => (
          <TaskRow key={t.id} task={t} onOpen={onOpen} showQty={false} meta={`${formatHour(t.start)} · ${t.location}`} />
        ))}
      </div>
    </section>
  )
}

export function RestockPanel({
  tasks,
  onSchedule,
}: {
  tasks: ScheduleTask[]
  onSchedule: (product: string, qty: number) => void
}) {
  return (
    <section aria-labelledby="restock-title" className={cn(card, "flex flex-col gap-3 p-5")}>
      <div className="flex items-center justify-between">
        <h3 id="restock-title" className="font-heading text-base font-semibold">
          Restock planner
        </h3>
        <a href="#" className="text-[13px] font-semibold text-mithi-bronze">
          All alerts
        </a>
      </div>
      {RESTOCK_ALERTS.map((alert) => {
        const inbound = tasks
          .filter((t) => t.type === "in" && t.title === alert.product && !t.done && taskStartsAt(t) >= SCHEDULE_NOW)
          .sort((a, b) => taskStartsAt(a).getTime() - taskStartsAt(b).getTime())[0]
        const pct = Math.max(2, Math.min(100, (alert.available / alert.reorderAt) * 100))
        return (
          <div key={alert.product} className="flex flex-col gap-2.5 rounded-2xl border border-mithi-line bg-mithi-paper p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{alert.product}</span>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-mithi-white",
                  alert.level === "Critical" ? "bg-mithi-bronze" : "bg-mithi-orange",
                )}
              >
                {alert.level}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-mithi-sand">
              <div className="h-full rounded-full bg-mithi-orange" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs text-mithi-gray">
              {alert.available} available · reorder at {alert.reorderAt}
            </span>
            {inbound ? (
              <span className="flex items-center gap-2 text-xs text-mithi-slate">
                <Truck className="size-3.5 text-mithi-bronze" aria-hidden />+{inbound.qty} arriving {dayName(parseISODate(inbound.date))}{" "}
                {formatShortDate(parseISODate(inbound.date))}, {formatHour(inbound.start)}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onSchedule(alert.product, alert.reorderAt * 2)}
                className={cn(btn.base, btn.brand, "self-start px-3.5 py-1.5 text-xs")}
              >
                <CalendarPlus className="size-3.5" aria-hidden />
                Schedule restock
              </button>
            )}
          </div>
        )
      })}
    </section>
  )
}
