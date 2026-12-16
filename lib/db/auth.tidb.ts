import 'server-only'
import { randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { warehouses } from '@/lib/wms/data'
import { SESSION_COOKIE, type StaffRole, type StaffUser } from '@/lib/wms/permissions'
import { getStaffByEmail, createSession as createSessionTidb, deleteSession as deleteSessionTidb, getSession, ensureTidbReady } from './tidb-queries'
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

export async function authenticate(email: string, password: string) {
  await ensureTidbReady()
  const row = await getStaffByEmail(email.trim().toLowerCase())
  if (!row || !verifyPassword(password, row.passwordHash)) return null
  return toStaffUser(row)
}

export async function createSession(staffId: string) {
  await ensureTidbReady()
  const token = randomBytes(32).toString('hex')
  const expiresAt = Date.now() + SESSION_TTL_MS
  await createSessionTidb(token, staffId, expiresAt)
  return { token, expiresAt }
}

export async function deleteSession(token: string) {
  await ensureTidbReady()
  await deleteSessionTidb(token)
}

export async function staffForToken(token: string | undefined): Promise<StaffUser | null> {
  if (!token) return null
  await ensureTidbReady()
  const row = await getSession(token)
  return row ? toStaffUser(row) : null
}

export async function getCurrentStaff() {
  return staffForToken((await cookies()).get(SESSION_COOKIE)?.value)
}