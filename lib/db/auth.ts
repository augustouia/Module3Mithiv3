import 'server-only'
import { randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { warehouses } from '@/lib/wms/data'
import { SESSION_COOKIE, type StaffRole, type StaffUser } from '@/lib/wms/permissions'
import { getDb } from './index'
import { verifyPassword } from './password'

const SESSION_TTL_MS = 1000 * 60 * 60 * 12

interface StaffRow {
  id: string
  email: string
  name: string
  role: StaffRole
  shift: string
  warehouseId: number | null
  passwordHash: string
}

function toStaffUser(row: StaffRow): StaffUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    shift: row.shift,
    warehouseId: row.warehouseId,
    assignedWarehouse:
      row.warehouseId === null
        ? 'All warehouses'
        : (warehouses.find((w) => w.id === row.warehouseId)?.name ?? 'Unassigned'),
  }
}

export function authenticate(email: string, password: string) {
  const row = getDb()
    .prepare('SELECT * FROM staff WHERE email = ?')
    .get(email.trim().toLowerCase()) as StaffRow | undefined
  if (!row || !verifyPassword(password, row.passwordHash)) return null
  return toStaffUser(row)
}

export function createSession(staffId: string) {
  const token = randomBytes(32).toString('hex')
  const expiresAt = Date.now() + SESSION_TTL_MS
  const db = getDb()
  db.prepare('DELETE FROM sessions WHERE expiresAt < ?').run(Date.now())
  db.prepare('INSERT INTO sessions (token, staffId, expiresAt) VALUES (?, ?, ?)').run(token, staffId, expiresAt)
  return { token, expiresAt }
}

export function deleteSession(token: string) {
  getDb().prepare('DELETE FROM sessions WHERE token = ?').run(token)
}

export function staffForToken(token: string | undefined): StaffUser | null {
  if (!token) return null
  const row = getDb()
    .prepare(
      `SELECT staff.* FROM sessions JOIN staff ON staff.id = sessions.staffId
       WHERE sessions.token = ? AND sessions.expiresAt > ?`,
    )
    .get(token, Date.now()) as StaffRow | undefined
  return row ? toStaffUser(row) : null
}

export async function getCurrentStaff() {
  return staffForToken((await cookies()).get(SESSION_COOKIE)?.value)
}
