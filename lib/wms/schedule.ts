export type TaskType = "in" | "out" | "count" | "res" | "move"

export type ScheduleTask = {
  id: string
  date: string
  start: number
  duration: number
  type: TaskType
  title: string
  qty: number
  location: string
  reference: string
  assignee: string
  done: boolean
}

export type TaskStatus = "Done" | "Overdue" | "In progress" | "Upcoming"

export type RestockAlert = {
  product: string
  level: "Critical" | "High"
  available: number
  reorderAt: number
}

export const DAY_START_HOUR = 6
export const DAY_END_HOUR = 19
export const SNAP_HOURS = 0.25

// Demo clock that matches the Floor Dashboard (Sat, Dec 9, 2028 · 10:15 AM).
// Replace with `new Date()` once tasks come from lib/db.
export const SCHEDULE_NOW = new Date(2028, 11, 9, 10, 15)

export const TASK_TYPES: Record<TaskType, { label: string; guidance: string }> = {
  in: {
    label: "Stock-in",
    guidance: "Receive against the PO, then putaway to the listed bin. Stock becomes available to sell after QA.",
  },
  out: {
    label: "Stock-out",
    guidance: "Pick, pack and stage at the dock. Reserved units are deducted on dispatch.",
  },
  count: {
    label: "Count / Adjust",
    guidance: "Variances found during the count are logged as stock adjustments for approval.",
  },
  res: {
    label: "Reservation",
    guidance: "Hold releases automatically at the scheduled time unless the order is fulfilled first.",
  },
  move: {
    label: "Bin transfer",
    guidance: "Transfer keeps on-hand totals unchanged and updates bin records.",
  },
}

export const TASK_TYPE_KEYS = Object.keys(TASK_TYPES) as TaskType[]

export const PRODUCTS = [
  "4K Camera Kit",
  "Smart Watch Pro",
  'Lenovo IdeaPad Slim 5 14"',
  "Heritage Gold Pendant",
  "Local Rice 5kg",
  "Zambales Mangoes 1kg",
]

export const LOCATIONS = ["Dock A", "Dock B", "Bin A-07", "Bin B-04", "Zone A", "Zone B", "Cold Room", "Office"]

export const RESTOCK_ALERTS: RestockAlert[] = [
  { product: "4K Camera Kit", level: "Critical", available: 0, reorderAt: 5 },
  { product: "Smart Watch Pro", level: "High", available: 9, reorderAt: 15 },
]

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export function toISODate(date: Date) {
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${m}-${d}`
}

export function parseISODate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function getWeekStart(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const offset = (start.getDay() + 6) % 7
  return addDays(start, -offset)
}

export function weekDates(weekStart: Date) {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
}

export function formatHour(hours: number) {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  const suffix = h >= 12 ? "PM" : "AM"
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${suffix}`
}

export function formatShortDate(date: Date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

export function dayName(date: Date) {
  return DAY_NAMES[date.getDay()]
}

export function taskStartsAt(task: Pick<ScheduleTask, "date" | "start">) {
  const date = parseISODate(task.date)
  date.setMinutes(Math.round(task.start * 60))
  return date
}

export function taskEndsAt(task: Pick<ScheduleTask, "date" | "start" | "duration">) {
  return taskStartsAt({ date: task.date, start: task.start + task.duration })
}

export function statusOf(task: ScheduleTask, now = SCHEDULE_NOW): TaskStatus {
  if (task.done) return "Done"
  if (taskEndsAt(task) <= now) return "Overdue"
  if (taskStartsAt(task) <= now) return "In progress"
  return "Upcoming"
}

export function qtyLabel(task: Pick<ScheduleTask, "type" | "qty">) {
  if (!task.qty) return ""
  if (task.type === "in") return `+${task.qty}`
  if (task.type === "out") return `\u2212${task.qty}`
  if (task.type === "res") return `${task.qty} held`
  return `${task.qty} units`
}

export function findClash(candidate: ScheduleTask, tasks: ScheduleTask[]) {
  const end = candidate.start + candidate.duration
  return tasks.find(
    (t) =>
      t.id !== candidate.id &&
      t.date === candidate.date &&
      t.location === candidate.location &&
      candidate.start < t.start + t.duration &&
      t.start < end,
  )
}

export function validateSlot(candidate: ScheduleTask, tasks: ScheduleTask[], now = SCHEDULE_NOW): string | null {
  if (candidate.start < DAY_START_HOUR || candidate.start + candidate.duration > DAY_END_HOUR) {
    return `Tasks must run between ${formatHour(DAY_START_HOUR)} and ${formatHour(DAY_END_HOUR)}.`
  }
  if (taskStartsAt(candidate) < now) return "Pick a time later than now."
  const clash = findClash(candidate, tasks)
  if (clash) return `${candidate.location} is booked for ${clash.reference} at ${formatHour(clash.start)}.`
  return null
}

let seq = 0
const task = (
  date: string,
  start: number,
  duration: number,
  type: TaskType,
  title: string,
  qty: number,
  location: string,
  reference: string,
  done = false,
): ScheduleTask => ({
  id: `tsk-${++seq}`,
  date,
  start,
  duration,
  type,
  title,
  qty,
  location,
  reference,
  assignee: "Maricel Dizon",
  done,
})

// Seed data — swap for a query in lib/db/queries.ts when persisting to mithi-wms.db.
export const SEED_TASKS: ScheduleTask[] = [
  task("2028-12-04", 8, 1.5, "in", "Local Rice 5kg", 200, "Dock A", "PO-2028-0311", true),
  task("2028-12-04", 13, 1, "out", "4K Camera Kit", 2, "Dock B", "SO-104851", true),
  task("2028-12-05", 7, 2, "count", "Cycle count · Zone B", 0, "Zone B", "CC-1205-B", true),
  task("2028-12-05", 14, 1, "move", "Lenovo IdeaPad Slim 5", 4, "Bin B-04", "MOV-20281205-007", true),
  task("2028-12-06", 10, 1.5, "in", "Zambales Mangoes 1kg", 80, "Cold Room", "PO-2028-0405", true),
  task("2028-12-06", 15, 1, "out", "Local Rice 5kg", 12, "Dock B", "SO-104882", true),
  task("2028-12-07", 9, 1, "res", "Smart Watch Pro", 6, "Bin A-07", "RSV-20281207-0032", true),
  task("2028-12-07", 13, 2, "count", "Cycle count · Jewelry vault", 0, "Zone A", "CC-1207-A", true),
  task("2028-12-08", 7, 1, "in", "Heritage Gold Pendant", 5, "Dock A", "PO-2028-0409", true),
  task("2028-12-08", 11, 1, "out", "Heritage Gold Pendant", 1, "Dock B", "SO-104860", true),
  task("2028-12-08", 16, 1, "count", "Damage write-off review", 3, "Office", "ADJ-0087", true),
  task("2028-12-09", 7.5, 1, "out", "Pick wave · Morning", 14, "Dock B", "WAVE-1209-AM", true),
  task("2028-12-09", 9, 1.5, "in", "4K Camera Kit", 12, "Dock A", "PO-2028-0418"),
  task("2028-12-09", 11, 1, "move", "4K Camera Kit", 12, "Bin B-04", "MOV-20281209-001"),
  task("2028-12-09", 13, 1, "out", "Smart Watch Pro", 3, "Dock B", "SO-104871"),
  task("2028-12-09", 15, 0.5, "res", "Smart Watch Pro", 22, "Bin A-07", "RSV-20281209-0041"),
  task("2028-12-09", 16, 1.5, "count", "Weekly inventory report", 0, "Office", "RPT-W49"),
  task("2028-12-10", 9, 2, "count", "Full count · Bulk racks", 0, "Zone A", "CC-1210-F"),
  task("2028-12-10", 14, 1, "res", "4K Camera Kit", 4, "Bin B-04", "RSV-20281210-0003"),
  task("2028-12-11", 8, 1.5, "in", "Smart Watch Pro", 30, "Dock A", "PO-2028-0422"),
  task("2028-12-11", 11, 1, "out", "Lenovo IdeaPad Slim 5", 2, "Dock B", "SO-104890"),
  task("2028-12-12", 10, 1, "move", "Zambales Mangoes 1kg", 40, "Cold Room", "MOV-20281212-004"),
  task("2028-12-13", 7, 2, "count", "Cycle count · Zone C", 0, "Zone B", "CC-1213-C"),
  task("2028-12-14", 13, 1, "in", "Local Rice 5kg", 150, "Dock A", "PO-2028-0425"),
  task("2028-12-15", 9, 1, "out", "Pick wave · Holiday orders", 38, "Dock B", "WAVE-1215-AM"),
]
