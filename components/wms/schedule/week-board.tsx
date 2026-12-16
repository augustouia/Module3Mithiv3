"use client"

import { useEffect, useRef, useState } from "react"
import { GripVertical } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DAY_END_HOUR,
  DAY_START_HOUR,
  SCHEDULE_NOW,
  SNAP_HOURS,
  TASK_TYPES,
  dayName,
  formatHour,
  qtyLabel,
  toISODate,
  validateSlot,
  weekDates,
  type ScheduleTask,
} from "@/lib/wms/schedule"
import { TYPE_STYLE } from "./schedule-ui"

const HOUR_PX = 56
const DRAG_THRESHOLD_PX = 5

type DragSession = {
  task: ScheduleTask
  pointerId: number
  originX: number
  originY: number
  grabOffsetY: number
  moved: boolean
}

type DragPreview = { id: string; date: string; start: number; error: string | null }

type WeekBoardProps = {
  weekStart: Date
  tasks: ScheduleTask[]
  allTasks: ScheduleTask[]
  onOpen: (id: string) => void
  onReschedule: (id: string, date: string, start: number) => void
}

export function WeekBoard({ weekStart, tasks, allTasks, onOpen, onReschedule }: WeekBoardProps) {
  const days = weekDates(weekStart)
  const isoDays = days.map(toISODate)
  const todayIso = toISODate(SCHEDULE_NOW)
  const nowHours = SCHEDULE_NOW.getHours() + SCHEDULE_NOW.getMinutes() / 60
  const hours = Array.from({ length: DAY_END_HOUR - DAY_START_HOUR }, (_, i) => DAY_START_HOUR + i)

  const columnsRef = useRef<HTMLDivElement>(null)
  const sessionRef = useRef<DragSession | null>(null)
  const suppressClickRef = useRef(false)
  const refocusIdRef = useRef<string | null>(null)
  const [preview, setPreview] = useState<DragPreview | null>(null)
  const previewRef = useRef<DragPreview | null>(null)

  useEffect(() => {
    const id = refocusIdRef.current
    if (!id) return
    refocusIdRef.current = null
    columnsRef.current?.querySelector<HTMLButtonElement>(`[data-task-id="${id}"]`)?.focus()
  }, [tasks])

  function slotFromPointer(clientX: number, clientY: number, session: DragSession) {
    const rect = columnsRef.current!.getBoundingClientRect()
    const colWidth = rect.width / 7
    const dayIndex = Math.min(6, Math.max(0, Math.floor((clientX - rect.left) / colWidth)))
    const raw = DAY_START_HOUR + (clientY - rect.top - session.grabOffsetY) / HOUR_PX
    const snapped = Math.round(raw / SNAP_HOURS) * SNAP_HOURS
    const start = Math.min(DAY_END_HOUR - session.task.duration, Math.max(DAY_START_HOUR, snapped))
    return { date: isoDays[dayIndex], start }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLButtonElement>, task: ScheduleTask) {
    if (task.done || e.button !== 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    sessionRef.current = {
      task,
      pointerId: e.pointerId,
      originX: e.clientX,
      originY: e.clientY,
      grabOffsetY: e.clientY - rect.top,
      moved: false,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLButtonElement>) {
    const session = sessionRef.current
    if (!session || session.pointerId !== e.pointerId) return
    if (!session.moved && Math.hypot(e.clientX - session.originX, e.clientY - session.originY) < DRAG_THRESHOLD_PX) {
      return
    }
    session.moved = true
    const { date, start } = slotFromPointer(e.clientX, e.clientY, session)
    const prev = previewRef.current
    if (prev && prev.date === date && prev.start === start) return
    const next = { id: session.task.id, date, start, error: validateSlot({ ...session.task, date, start }, allTasks) }
    previewRef.current = next
    setPreview(next)
  }

  function finishDrag(commit: boolean) {
    const session = sessionRef.current
    sessionRef.current = null
    if (!session?.moved) return
    suppressClickRef.current = true
    const current = previewRef.current
    previewRef.current = null
    setPreview(null)
    if (commit && current && (current.date !== session.task.date || current.start !== session.task.start)) {
      refocusIdRef.current = session.task.id
      onReschedule(session.task.id, current.date, current.start)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, task: ScheduleTask) {
    if (task.done) return
    const dayIndex = isoDays.indexOf(task.date)
    let date = task.date
    let start = task.start
    if (e.key === "ArrowLeft" && dayIndex > 0) date = isoDays[dayIndex - 1]
    else if (e.key === "ArrowRight" && dayIndex < 6) date = isoDays[dayIndex + 1]
    else if (e.key === "ArrowUp") start = Math.max(DAY_START_HOUR, start - SNAP_HOURS * 2)
    else if (e.key === "ArrowDown") start = Math.min(DAY_END_HOUR - task.duration, start + SNAP_HOURS * 2)
    else return
    e.preventDefault()
    if (date === task.date && start === task.start) return
    refocusIdRef.current = task.id
    onReschedule(task.id, date, start)
  }

  const dragging = preview ? allTasks.find((t) => t.id === preview.id) : undefined

  return (
    <div className="overflow-x-auto rounded-2xl border border-mithi-line">
      <p id="drag-hint" className="sr-only">
        Drag to reschedule, or use arrow keys: left and right change the day, up and down move by 30 minutes.
      </p>
      <div className="grid min-w-[820px] grid-cols-[56px_1fr]">
        <div className="border-b border-mithi-line bg-mithi-paper" />
        <div className="grid grid-cols-7">
          {days.map((d, i) => {
            const iso = isoDays[i]
            const isToday = iso === todayIso
            const count = tasks.filter((t) => t.date === iso).length
            return (
              <div
                key={iso}
                className={cn(
                  "flex flex-col gap-0.5 border-b border-l border-mithi-line px-2 py-2.5",
                  isToday ? "bg-mithi-sand" : "bg-mithi-paper",
                )}
              >
                <span className="text-[10px] uppercase tracking-[0.14em] text-mithi-gray">{dayName(d)}</span>
                <span className="flex items-center gap-2 font-heading text-lg font-semibold">
                  {d.getDate()}
                  {isToday && (
                    <span className="rounded-full bg-mithi-orange px-2 py-0.5 font-sans text-[9px] tracking-widest text-mithi-white">
                      TODAY
                    </span>
                  )}
                </span>
                <span className="mt-1.5 h-1 overflow-hidden rounded bg-mithi-sand" title={`${count} tasks`}>
                  <span className="block h-full bg-mithi-bronze" style={{ width: `${Math.min(100, count * 20)}%` }} />
                </span>
              </div>
            )
          })}
        </div>

        <div aria-hidden>
          {hours.map((h) => (
            <div key={h} className="-translate-y-2 pr-2 text-right text-[10px] text-mithi-gray" style={{ height: HOUR_PX }}>
              {h === DAY_START_HOUR ? "" : formatHour(h).replace(":00", "")}
            </div>
          ))}
        </div>

        <div ref={columnsRef} className="grid grid-cols-7" style={{ height: hours.length * HOUR_PX }}>
          {isoDays.map((iso) => {
            const isToday = iso === todayIso
            const showGhost = preview && dragging && preview.date === iso
            return (
              <div
                key={iso}
                className={cn("relative border-l border-mithi-line", isToday && "bg-mithi-sand/40")}
                style={{
                  backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${HOUR_PX - 1}px, var(--color-mithi-line) ${HOUR_PX - 1}px ${HOUR_PX}px)`,
                }}
              >
                {isToday && nowHours >= DAY_START_HOUR && nowHours <= DAY_END_HOUR && (
                  <div
                    className="pointer-events-none absolute inset-x-0 z-30 h-0.5 bg-mithi-orange before:absolute before:-left-1 before:-top-1 before:size-2.5 before:rounded-full before:bg-mithi-orange"
                    style={{ top: (nowHours - DAY_START_HOUR) * HOUR_PX }}
                    aria-label={`Current time ${formatHour(nowHours)}`}
                  />
                )}

                {tasks
                  .filter((t) => t.date === iso)
                  .map((t) => {
                    const style = TYPE_STYLE[t.type]
                    const isDragSource = preview?.id === t.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        data-task-id={t.id}
                        aria-describedby={t.done ? undefined : "drag-hint"}
                        aria-label={`${TASK_TYPES[t.type].label}: ${t.title}, ${formatHour(t.start)}${t.done ? ", completed" : ""}`}
                        onPointerDown={(e) => handlePointerDown(e, t)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={() => finishDrag(true)}
                        onPointerCancel={() => finishDrag(false)}
                        onKeyDown={(e) => handleKeyDown(e, t)}
                        onClick={() => {
                          if (suppressClickRef.current) {
                            suppressClickRef.current = false
                            return
                          }
                          onOpen(t.id)
                        }}
                        className={cn(
                          "group absolute inset-x-1 z-10 flex flex-col overflow-hidden rounded-xl px-2 py-1.5 text-left text-[11px] leading-tight transition-[box-shadow,opacity,transform]",
                          style.tone,
                          t.done
                            ? "cursor-pointer opacity-50"
                            : "cursor-grab touch-none select-none hover:-translate-y-px hover:shadow-md active:cursor-grabbing",
                          isDragSource && "opacity-35 shadow-none",
                        )}
                        style={{ top: (t.start - DAY_START_HOUR) * HOUR_PX + 2, height: Math.max(t.duration * HOUR_PX - 4, 24) }}
                      >
                        <span className="flex items-center gap-1">
                          {!t.done && (
                            <GripVertical className="-ml-1 size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-60" aria-hidden />
                          )}
                          <span className={cn("truncate text-[11.5px] font-semibold", t.done && "line-through")}>
                            {t.title}
                          </span>
                        </span>
                        {t.duration >= 1 && (
                          <span className="truncate opacity-85">
                            {formatHour(t.start)} · {qtyLabel(t) || t.location}
                          </span>
                        )}
                        {t.duration >= 1.5 && <span className="truncate opacity-85">{t.reference}</span>}
                      </button>
                    )
                  })}

                {showGhost && (
                  <div
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute inset-x-1 z-20 flex flex-col gap-0.5 rounded-xl border-2 border-dashed px-2 py-1.5 text-[11px] font-semibold leading-tight shadow-lg",
                      preview.error
                        ? "border-mithi-bronze bg-mithi-white text-mithi-bronze"
                        : "border-mithi-orange bg-mithi-white text-mithi-navy",
                    )}
                    style={{
                      top: (preview.start - DAY_START_HOUR) * HOUR_PX + 2,
                      height: Math.max(dragging.duration * HOUR_PX - 4, 24),
                    }}
                  >
                    <span className="truncate">
                      {formatHour(preview.start)} – {formatHour(preview.start + dragging.duration)}
                    </span>
                    {dragging.duration >= 1 && (
                      <span className="line-clamp-2 font-medium opacity-90">{preview.error ?? dragging.title}</span>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
