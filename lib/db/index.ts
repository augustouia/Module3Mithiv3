import 'server-only'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { seedDatabase } from './seed'

const DB_PATH = process.env.VERCEL
  ? '/tmp/mithi-wms.db'
  : path.join(process.cwd(), 'data', 'mithi-wms.db')

const SCHEMA = `
CREATE TABLE IF NOT EXISTS staff (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('WAREHOUSE_PERSONNEL', 'INVENTORY_STAFF')),
  shift TEXT NOT NULL,
  warehouseId INTEGER,
  passwordHash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  staffId TEXT NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  expiresAt INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  store TEXT NOT NULL,
  category TEXT NOT NULL,
  uom TEXT NOT NULL,
  image TEXT NOT NULL,
  reorderPoint INTEGER NOT NULL,
  reorderQuantity INTEGER NOT NULL,
  averageCost REAL NOT NULL,
  abc TEXT NOT NULL,
  warehouseId INTEGER NOT NULL,
  binCode TEXT NOT NULL,
  lotNumber TEXT,
  expiryDate TEXT,
  physical INTEGER NOT NULL CHECK (physical >= 0),
  reserved INTEGER NOT NULL CHECK (reserved >= 0),
  damaged INTEGER NOT NULL CHECK (damaged >= 0)
);
CREATE TABLE IF NOT EXISTS movements (
  id INTEGER PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  referenceType TEXT NOT NULL,
  referenceNumber TEXT,
  productId INTEGER NOT NULL REFERENCES products(id),
  warehouseId INTEGER NOT NULL,
  fromBin TEXT,
  toBin TEXT,
  quantityBefore INTEGER NOT NULL,
  quantityDelta INTEGER NOT NULL,
  quantityAfter INTEGER NOT NULL,
  performedBy TEXT NOT NULL,
  role TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  notes TEXT
);
CREATE TABLE IF NOT EXISTS reservations (
  id INTEGER PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  referenceType TEXT NOT NULL,
  productId INTEGER NOT NULL REFERENCES products(id),
  warehouseId INTEGER NOT NULL,
  requested INTEGER NOT NULL,
  reserved INTEGER NOT NULL,
  status TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  expiresAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS alerts (
  id INTEGER PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  productId INTEGER NOT NULL REFERENCES products(id),
  warehouseId INTEGER NOT NULL,
  reorderPoint INTEGER NOT NULL,
  available INTEGER NOT NULL,
  status TEXT NOT NULL,
  priority TEXT NOT NULL,
  createdAt TEXT NOT NULL
);
`

const globalForDb = globalThis as unknown as { mithiDb?: DatabaseSync }

function open() {
  mkdirSync(path.dirname(DB_PATH), { recursive: true })
  const db = new DatabaseSync(DB_PATH)
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')
  db.exec(SCHEMA)
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM staff').get() as { count: number }
  if (count === 0) seedDatabase(db)
  return db
}

export function getDb() {
  globalForDb.mithiDb ??= open()
  return globalForDb.mithiDb
}

export function transaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb()
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn(db)
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

/** SQLite returns NULL for empty optional columns; the app types use undefined. */
export function clean<T>(row: unknown): T {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(row as Record<string, unknown>)) if (v !== null) out[k] = v
  return out as T
}
