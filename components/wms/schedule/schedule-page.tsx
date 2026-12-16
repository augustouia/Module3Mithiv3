"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ArrowRight, CalendarPlus, CheckCircle2, ChevronLeft, ChevronRight, Search } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  SCHEDULE_NOW,
  TASK_TYPES,
  TASK_TYPE_KEYS,
  addDays,
  dayName,
  formatHour,
  formatShortDate,
  getWeekStart,
  parseISODate,
  taskStartsAt,
  toISODate,
  validateSlot,
  type ScheduleTask,
  type TaskType,
} from "@/lib/wms/schedule"
import { AgendaList } from "./agenda-list"
import { ScheduleKpis } from "./schedule-kpis"
import { TYPE_STYLE, btn, card } from "./schedule-ui"
import { RestockPanel, TodayPanel } from "./side-panels"
import { TaskDialog, type TaskPrefill } from "./task-dialog"
import { TaskDrawer } from "./task-drawer"
import { WeekBoard } from "./week-board"

type Toast = { id: number; message: string; undo?: () => void }

type SchedulePageProps = {
  initialTasks: ScheduleTask[]
  hubName: string
  userFirstName: string
}

export function SchedulePage({ initialTasks, hubName, userFirstName }: SchedulePageProps) {
  const currentWeek = getWeekStart(SCHEDULE_NOW)
  const [tasks, setTasks] = useState(initialTasks)
  const [weekStart, setWeekStart] = useState(currentWeek)
  const [view, setView] = useState<"week" | "agenda">("week")
  const [activeTypes, setActiveTypes] = useState<Set<TaskType>>(() => new Set(TASK_TYPE_KEYS))
  const [query, setQuery] = useState("")
  const [openId, setOpenId] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ open: boolean; prefill: TaskPrefill }>({ open: false, prefill: {} })
  const [toast, setToast] = useState<Toast | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const showToast = useCallback((message: string, undo?: () => void) => {
    clearTimeout(toastTimer.current)
    setToast({ id: Date.now(), message, undo })
    toastTimer.current = setTimeout(() => setToast(null), 5000)
  }, [])
  useEffect(() => () => clearTimeout(toastTimer.current), [])

  const weekIso = useMemo(
    () => new Set(Array.from({ length: 7 }, (_, i) => toISODate(addDays(weekStart, i)))),
    [weekStart],
  )
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tasks.filter(
      (t) =>
        weekIso.has(t.date) &&
        activeTypes.has(t.type) &&
        (!q || [t.title, t.reference, t.location].some((s) => s.toLowerCase().includes(q))),
    )
  }, [tasks, weekIso, activeTypes, query])

  const reschedule = useCallback(
    (id: string, date: string, start: number) => {
      const original = tasks.find((t) => t.id === id)
      if (!original) return
      const moved = { ...original, date, start, done: false }
      const problem = validateSlot(moved, tasks)
      if (problem) return showToast(`Couldn\u2019t move ${original.reference}: ${problem}`)
      setTasks((list) => list.map((t) => (t.id === id ? moved : t)))
      showToast(
        `${original.reference} moved to ${dayName(parseISODate(date))} ${formatHour(start)}`,
        () => setTasks((list) => list.map((t) => (t.id === id ? original : t))),
      )
    },
    [tasks, showToast],
  )

  const closeDrawer = useCallback(() => setOpenId(null), [])

  function pushOneDay(id: string) {
    const t = tasks.find((x) => x.id === id)
    if (!t) return
    const next = toISODate(addDays(parseISODate(t.date), 1))
    reschedule(id, next, t.start)
    setOpenId(null)
  }

  function complete(id: string) {
    const t = tasks.find((x) => x.id === id)
    setTasks((list) => list.map((x) => (x.id === id ? { ...x, done: true } : x)))
    setOpenId(null)
    if (t) showToast(`${t.reference} marked complete`)
  }

  function openDialog(prefill: TaskPrefill = {}) {
    const inThisWeek = toISODate(weekStart) === toISODate(currentWeek)
    setDialog({
      open: true,
      prefill: {
        date: inThisWeek ? toISODate(SCHEDULE_NOW) : toISODate(weekStart),
        start: inThisWeek ? 11 : 8,
        ...prefill,
      },
    })
  }

  const nextInbound = tasks
    .filter((t) => t.type === "in" && !t.done && taskStartsAt(t) >= SCHEDULE_NOW)
    .sort((a, b) => taskStartsAt(a).getTime() - taskStartsAt(b).getTime())[0]
  const weekEnd = addDays(weekStart, 6)

  return (
    <main className="flex flex-col gap-6 px-4 py-6 lg:p-8">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-bold leading-tight lg:text-4xl">Inventory Schedule</h1>
        <p className="text-mithi-slate">Planned receipts, dispatches, counts and holds for {hubName}.</p>
      </div>

      <section
        aria-labelledby="schedule-hero-title"
        className="relative flex flex-col gap-4 overflow-hidden rounded-[28px] bg-mithi-navy p-7 text-mithi-white lg:p-10"
      >
        <div
          aria-hidden
          className="absolute -right-24 top-1/2 hidden size-72 -translate-y-1/2 rounded-full border-[56px] border-mithi-orange md:block"
        />
        <span className="text-[11px] uppercase tracking-[0.2em] opacity-90">
          Planning · {hubName} · Week of {formatShortDate(currentWeek)}, {currentWeek.getFullYear()}
        </span>
        <h2 id="schedule-hero-title" className="max-w-2xl text-balance font-display text-3xl font-bold leading-tight lg:text-[40px]">
          Plano muna, {userFirstName}!
        </h2>
        <p className="relative max-w-xl text-pretty leading-relaxed opacity-90">
          {nextInbound
            ? `Next arrival: ${nextInbound.title} (+${nextInbound.qty}) at ${nextInbound.location}, ${dayName(parseISODate(nextInbound.date))} ${formatHour(nextInbound.start)}. Drag any task on the calendar to reschedule it.`
            : "No inbound deliveries pending. Drag any task on the calendar to reschedule it."}
        </p>
        <div className="relative flex flex-wrap gap-3">
          <button type="button" onClick={() => openDialog()} className={cn(btn.base, btn.brand)}>
            <CalendarPlus className="size-4" aria-hidden />
            Schedule task
          </button>
          <button type="button" onClick={() => setWeekStart(currentWeek)} className={cn(btn.base, btn.ghost)}>
            Jump to today
            <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      </section>

      <ScheduleKpis tasks={tasks} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="sched-title" className={cn(card, "flex min-w-0 flex-col gap-4 p-5")}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 id="sched-title" className="font-heading text-base font-semibold">
              Weekly schedule
            </h3>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Previous week" onClick={() => setWeekStart((w) => addDays(w, -7))} className={btn.icon}>
                <ChevronLeft className="size-4" aria-hidden />
              </button>
              <span aria-live="polite" className="min-w-36 text-center font-semibold">
                {formatShortDate(weekStart)} – {formatShortDate(weekEnd)}
              </span>
              <button type="button" aria-label="Next week" onClick={() => setWeekStart((w) => addDays(w, 7))} className={btn.icon}>
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </div>
            <div role="group" aria-label="View" className="flex rounded-full bg-mithi-sand p-0.5">
              {(["week", "agenda"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={view === v}
                  onClick={() => setView(v)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize text-mithi-slate",
                    view === v && "bg-mithi-white text-mithi-navy shadow-sm",
                  )}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="group" aria-label="Filter task types" className="flex flex-wrap gap-2">
              {TASK_TYPE_KEYS.map((k) => {
                const on = activeTypes.has(k)
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setActiveTypes((prev) => {
                        const next = new Set(prev)
                        if (on) next.delete(k)
                        else next.add(k)
                        return next
                      })
                    }
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border border-mithi-line bg-mithi-white px-3 py-1.5 text-xs font-medium",
                      !on && "opacity-45",
                    )}
                  >
                    <span className={cn("size-2 rounded-full", TYPE_STYLE[k].dot)} />
                    {TASK_TYPES[k].label}
                  </button>
                )
              })}
            </div>
            <label className="flex w-full items-center gap-2 rounded-xl border border-mithi-line bg-mithi-paper px-3 py-1.5 sm:w-64">
              <Search className="size-4 text-mithi-gray" aria-hidden />
              <span className="sr-only">Search schedule</span>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search SKU, reference, dock..."
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-mithi-gray"
              />
            </label>
          </div>

          {view === "week" ? (
            <WeekBoard weekStart={weekStart} tasks={visible} allTasks={tasks} onOpen={setOpenId} onReschedule={reschedule} />
          ) : (
            <AgendaList weekStart={weekStart} tasks={visible} onOpen={setOpenId} />
          )}
        </section>

        <div className="flex flex-col gap-4">
          <TodayPanel tasks={tasks} onOpen={setOpenId} />
          <RestockPanel tasks={tasks} onSchedule={(product, qty) => openDialog({ type: "in", product, qty })} />
        </div>
      </div>

      <TaskDrawer task={tasks.find((t) => t.id === openId)} onClose={closeDrawer} onComplete={complete} onPushDay={pushOneDay} />
      <TaskDialog
        open={dialog.open}
        prefill={dialog.prefill}
        weekStart={weekStart}
        tasks={tasks}
        onClose={() => setDialog((d) => ({ ...d, open: false }))}
        onCreate={(task) => {
          setTasks((list) => [...list, task])
          setDialog((d) => ({ ...d, open: false }))
          showToast(`${task.reference} added to ${dayName(parseISODate(task.date))}`)
        }}
      />

      <div
        role="status"
        aria-live="polite"
        className={cn(
          "fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-mithi-navy px-4 py-3 font-medium text-mithi-white shadow-lg transition-all",
          toast ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0",
        )}
      >
        {toast && (
          <>
            <CheckCircle2 className="size-4 shrink-0 text-mithi-orange" aria-hidden />
            <span className="text-sm">{toast.message}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  toast.undo?.()
                  setToast(null)
                }}
                className="rounded-full px-2.5 py-1 text-sm font-semibold text-mithi-orange hover:bg-mithi-white/10"
              >
                Undo
              </button>
            )}
          </>
        )}
      </div>
    </main>
  )
}
