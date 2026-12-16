"use client"

import { useEffect, useRef, useState } from "react"
import { CalendarPlus, X } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DAY_END_HOUR,
  DAY_START_HOUR,
  LOCATIONS,
  PRODUCTS,
  TASK_TYPES,
  TASK_TYPE_KEYS,
  dayName,
  formatHour,
  formatShortDate,
  toISODate,
  validateSlot,
  weekDates,
  type ScheduleTask,
  type TaskType,
} from "@/lib/wms/schedule"
import { TYPE_STYLE, btn } from "./schedule-ui"

export type TaskPrefill = { type?: TaskType; product?: string; qty?: number; date?: string; start?: number }

type TaskDialogProps = {
  open: boolean
  prefill: TaskPrefill
  weekStart: Date
  tasks: ScheduleTask[]
  onClose: () => void
  onCreate: (task: ScheduleTask) => void
}

const field =
  "rounded-xl border border-mithi-line bg-mithi-paper px-3 py-2.5 text-sm outline-none focus:border-mithi-orange focus:bg-mithi-white"
const labelCls = "text-xs font-medium text-mithi-slate"

export function TaskDialog({ open, prefill, weekStart, tasks, onClose, onCreate }: TaskDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setError("")
      dialog.showModal()
    } else if (!open && dialog.open) dialog.close()
  }, [open])

  const days = weekDates(weekStart)
  const startOptions: number[] = []
  for (let h = DAY_START_HOUR; h <= DAY_END_HOUR - 0.5; h += 0.5) startOptions.push(h)

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const type = data.get("type") as TaskType
    const qty = Number(data.get("qty"))
    if (type !== "count" && (!Number.isInteger(qty) || qty < 1 || qty > 10000)) {
      return setError("Enter a whole quantity between 1 and 10,000.")
    }
    const product = String(data.get("product"))
    const date = String(data.get("date"))
    const reference =
      String(data.get("reference") ?? "").trim().slice(0, 24) ||
      `${type.toUpperCase()}-${date.replaceAll("-", "")}-${String(tasks.length + 1).padStart(3, "0")}`
    const candidate: ScheduleTask = {
      id: `tsk-${crypto.randomUUID()}`,
      type,
      title: product,
      qty: type === "count" ? 0 : qty,
      location: String(data.get("location")),
      date,
      start: Number(data.get("start")),
      duration: Number(data.get("duration")),
      reference,
      assignee: "Maricel Dizon",
      done: false,
    }
    const problem = validateSlot(candidate, tasks)
    if (problem) return setError(problem)
    onCreate(candidate)
  }

  const formKey = JSON.stringify(prefill) + toISODate(weekStart)

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="task-dialog-title"
      className="m-auto w-[min(540px,calc(100%-32px))] rounded-3xl bg-mithi-white p-0 text-mithi-navy backdrop:bg-mithi-navy/45"
    >
      <div className="flex items-start justify-between gap-3 px-6 pb-2 pt-6">
        <div className="flex flex-col gap-1">
          <h3 id="task-dialog-title" className="font-heading text-xl font-semibold">
            Schedule a task
          </h3>
          <p className="text-[13px] text-mithi-gray">Book a stock movement, count, or hold on the floor calendar.</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className={btn.icon}>
          <X className="size-4" aria-hidden />
        </button>
      </div>

      {open && (
        <form key={formKey} onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-3.5 px-6 pb-6 pt-4 sm:grid-cols-2">
          <fieldset className="flex flex-col gap-1.5 sm:col-span-2">
            <legend className={cn(labelCls, "mb-1.5")}>Task type</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TASK_TYPE_KEYS.map((k) => (
                <label
                  key={k}
                  className="flex cursor-pointer items-center gap-2 rounded-xl border border-mithi-line px-2.5 py-2 text-xs font-medium has-[:checked]:border-mithi-orange has-[:checked]:bg-mithi-orange/10 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-mithi-orange"
                >
                  <input type="radio" name="type" value={k} defaultChecked={k === (prefill.type ?? "in")} className="sr-only" />
                  <span className={cn("size-2 rounded-full", TYPE_STYLE[k].dot)} />
                  {TASK_TYPES[k].label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor="f-product" className={labelCls}>Product / SKU</label>
            <select id="f-product" name="product" defaultValue={prefill.product ?? PRODUCTS[0]} className={field}>
              {PRODUCTS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-qty" className={labelCls}>Quantity</label>
            <input id="f-qty" name="qty" type="number" min={1} max={10000} step={1} defaultValue={prefill.qty ?? 10} className={field} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-location" className={labelCls}>Dock / bin</label>
            <select id="f-location" name="location" defaultValue={LOCATIONS[0]} className={field}>
              {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-date" className={labelCls}>Day</label>
            <select id="f-date" name="date" defaultValue={prefill.date ?? toISODate(days[0])} className={field}>
              {days.map((d) => (
                <option key={toISODate(d)} value={toISODate(d)}>
                  {dayName(d)}, {formatShortDate(d)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-start" className={labelCls}>Start</label>
            <select id="f-start" name="start" defaultValue={String(prefill.start ?? 11)} className={field}>
              {startOptions.map((h) => <option key={h} value={h}>{formatHour(h)}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-duration" className={labelCls}>Duration</label>
            <select id="f-duration" name="duration" defaultValue="1" className={field}>
              <option value="0.5">30 min</option>
              <option value="1">1 hour</option>
              <option value="1.5">1.5 hours</option>
              <option value="2">2 hours</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-reference" className={labelCls}>Reference</label>
            <input id="f-reference" name="reference" type="text" maxLength={24} placeholder="e.g. PO-2028-0420" className={field} />
          </div>

          <p role="alert" className="min-h-4 text-xs font-medium text-mithi-bronze sm:col-span-2">{error}</p>
          <div className="flex justify-end gap-2.5 sm:col-span-2">
            <button type="button" onClick={onClose} className={cn(btn.base, btn.outline)}>Cancel</button>
            <button type="submit" className={cn(btn.base, btn.brand)}>
              <CalendarPlus className="size-4" aria-hidden />
              Add to schedule
            </button>
          </div>
        </form>
      )}
    </dialog>
  )
}
