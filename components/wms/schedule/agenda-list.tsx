import {
  TASK_TYPES,
  dayName,
  formatHour,
  formatShortDate,
  qtyLabel,
  statusOf,
  toISODate,
  weekDates,
  type ScheduleTask,
} from "@/lib/wms/schedule"
import { StatusPill, TypeIcon } from "./schedule-ui"

export function AgendaList({
  weekStart,
  tasks,
  onOpen,
}: {
  weekStart: Date
  tasks: ScheduleTask[]
  onOpen: (id: string) => void
}) {
  const days = weekDates(weekStart)

  if (!tasks.length) {
    return <p className="py-6 text-center text-mithi-slate">No tasks match these filters.</p>
  }

  return (
    <div className="flex flex-col">
      {days.map((d) => {
        const iso = toISODate(d)
        const items = tasks.filter((t) => t.date === iso).sort((a, b) => a.start - b.start)
        if (!items.length) return null
        return (
          <section key={iso} aria-label={`${dayName(d)} ${formatShortDate(d)}`} className="flex flex-col">
            <h4 className="border-b border-mithi-line pb-1.5 pt-3.5 text-[11px] uppercase tracking-[0.16em] text-mithi-gray">
              {dayName(d)} · {formatShortDate(d)}
            </h4>
            {items.map((t) => (
              <TaskRow key={t.id} task={t} onOpen={onOpen} meta={`${TASK_TYPES[t.type].label} · ${t.reference}`} />
            ))}
          </section>
        )
      })}
    </div>
  )
}

export function TaskRow({
  task,
  meta,
  onOpen,
  showQty = true,
}: {
  task: ScheduleTask
  meta: string
  onOpen: (id: string) => void
  showQty?: boolean
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(task.id)}
      className="flex w-full items-center gap-3.5 border-b border-mithi-line py-3 text-left last:border-b-0 hover:bg-mithi-paper"
    >
      <TypeIcon type={task.type} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{task.title}</span>
        <span className="truncate text-xs text-mithi-gray">{meta}</span>
      </span>
      <span className="flex flex-col items-end gap-1 text-xs text-mithi-gray">
        {showQty && <span className="text-[13px] font-semibold text-mithi-navy">{qtyLabel(task) || formatHour(task.start)}</span>}
        <StatusPill status={statusOf(task)} />
      </span>
    </button>
  )
}
