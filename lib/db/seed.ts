import type { DatabaseSync, SQLInputValue } from 'node:sqlite'
import * as data from '@/lib/wms/data'
import { hashPassword } from './password'

export const DEMO_PASSWORD = 'Mithi@2026'

export const DEMO_ACCOUNTS = [
  { id: 'wh-maricel', email: 'maricel@mithi.ph', name: 'Maricel Dizon', role: 'WAREHOUSE_PERSONNEL', shift: 'Morning shift · 6AM–2PM', warehouseId: 1 },
  { id: 'wh-aileen', email: 'aileen@mithi.ph', name: 'Aileen Cruz', role: 'WAREHOUSE_PERSONNEL', shift: 'Mid shift · 10AM–6PM', warehouseId: 3 },
  { id: 'inv-jomar', email: 'jomar@mithi.ph', name: 'Jomar Santos', role: 'INVENTORY_STAFF', shift: 'Office · 8AM–5PM', warehouseId: null },
  { id: 'inv-ana', email: 'ana@mithi.ph', name: 'Ana Reyes', role: 'INVENTORY_STAFF', shift: 'Office · 9AM–6PM', warehouseId: null },
] as const

function insertAll(db: DatabaseSync, table: string, rows: object[]) {
  if (rows.length === 0) return
  const columns = [...new Set(rows.flatMap((r) => Object.keys(r)))]
  const stmt = db.prepare(
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
  )
  for (const row of rows) {
    const record = row as Record<string, SQLInputValue | undefined>
    stmt.run(...columns.map((c) => record[c] ?? null))
  }
}

export function seedDatabase(db: DatabaseSync) {
  db.exec('BEGIN')
  try {
    insertAll(
      db,
      'staff',
      DEMO_ACCOUNTS.map((a) => ({ ...a, passwordHash: hashPassword(DEMO_PASSWORD) })),
    )
    insertAll(db, 'products', data.products)
    insertAll(db, 'movements', data.movements)
    insertAll(db, 'reservations', data.reservations)
    insertAll(db, 'alerts', data.alerts)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
