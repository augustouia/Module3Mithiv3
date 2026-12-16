import { ArrowDownLeft, ArrowUpRight, CalendarCheck, Hourglass } from "lucide-react"
import { cn } from "@/lib/utils"
import { SCHEDULE_NOW, addDays, getWeekStart, taskStartsAt, toISODate, type ScheduleTask } from "@/lib/wms/schedule"
import { card } from "./schedule-ui"

export function ScheduleKpis({ tasks }: { tasks: ScheduleTask[] }) {
  const weekStart = getWeekStart(SCHEDULE_NOW)
  const weekIso = new Set(Array.from({ length: 7 }, (_, i) => toISODate(addDays(weekStart, i))))
  const thisWeek = tasks.filter((t) => weekIso.has(t.date))
  const today = thisWeek.filter((t) => t.date === toISODate(SCHEDULE_NOW))
  const inbound = thisWeek.filter((t) => t.type === "in")
  const outbound = thisWeek.filter((t) => t.type === "out")
  const horizon = new Date(SCHEDULE_NOW.getTime() + 48 * 3600 * 1000)
  const holds = tasks.filter((t) => {
    const at = taskStartsAt(t)
    return t.type === "res" && !t.done && at >= SCHEDULE_NOW && at <= horizon
  })

  const items = [
    { label: "Scheduled today", value: today.length, sub: `${today.filter((t) => t.done).length} completed`, icon: CalendarCheck },
    { label: "Inbound this week", value: inbound.reduce((s, t) => s + t.qty, 0), sub: `${inbound.length} receipts`, icon: ArrowDownLeft },
    { label: "Outbound this week", value: outbound.reduce((s, t) => s + t.qty, 0), sub: `${outbound.length} dispatches`, icon: ArrowUpRight },
    { label: "Holds expiring", value: holds.length, sub: "within 48 hours", icon: Hourglass, hot: true },
  ]

  return (
    <section aria-label="Schedule summary" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {items.map(({ label, value, sub, icon: Icon, hot }) => (
        <div key={label} className={cn(card, "flex flex-col gap-4 p-5")}>
          <div className="flex items-center gap-2.5 text-mithi-slate">
            <span
              className={cn(
                "grid size-8 place-items-center",
                hot ? "rounded-lg bg-mithi-orange text-mithi-white" : "rounded-full bg-mithi-sand",
              )}
            >
              <Icon className="size-4" aria-hidden />
            </span>
            <span className="text-sm">{label}</span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <span className="font-heading text-3xl font-semibold leading-none lg:text-4xl">{value}</span>
            <span className="text-right text-[11px] text-mithi-gray">{sub}</span>
          </div>
        </div>
      ))}
    </section>
  )
}
