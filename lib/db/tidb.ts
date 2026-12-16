import 'server-only'
import mysql from 'mysql2/promise'

const DB_HOST = process.env.DB_HOST
const DB_PORT = process.env.DB_PORT ? parseInt(process.env.DB_PORT) : 4000
const DB_NAME = process.env.DB_NAME
const DB_USER = process.env.DB_USER
const DB_PASSWORD = process.env.DB_PASSWORD

if (!DB_HOST || !DB_NAME || !DB_USER || !DB_PASSWORD) {
  throw new Error('Missing TiDB Cloud environment variables. Please check .env.local')
}

const globalForPool = globalThis as unknown as { tidbPool?: mysql.Pool }

function getPool(): mysql.Pool {
  if (!globalForPool.tidbPool) {
    globalForPool.tidbPool = mysql.createPool({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
      ssl: { rejectUnauthorized: true },
      waitForConnections: true,
      connectionLimit: 10,
      maxIdle: 5,
      idleTimeout: 60000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0,
    })
  }
  return globalForPool.tidbPool
}

export async function getTidbConnection(): Promise<mysql.PoolConnection> {
  const pool = getPool()
  return pool.getConnection()
}

export async function tidbQuery<T = any>(sql: string, params: any[] = []): Promise<T[]> {
  const pool = getPool()
  const [rows] = await pool.execute(sql, params)
  return rows as T[]
}

export async function tidbExecute(sql: string, params: any[] = []): Promise<mysql.ResultSetHeader> {
  const pool = getPool()
  const [result] = await pool.execute(sql, params)
  return result as mysql.ResultSetHeader
}

export async function tidbTransaction<T>(fn: (conn: mysql.PoolConnection) => Promise<T>): Promise<T> {
  const conn = await getTidbConnection()
  await conn.beginTransaction()
  try {
    const result = await fn(conn)
    await conn.commit()
    return result
  } catch (error) {
    await conn.rollback()
    throw error
  } finally {
    conn.release()
  }
}

export async function initTidbSchema(): Promise<void> {
  const pool = getPool()

  // Create tables matching the SQLite schema but with MySQL syntax
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS staff (
      id VARCHAR(64) PRIMARY KEY,
      email VARCHAR(254) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL,
      role ENUM('WAREHOUSE_PERSONNEL', 'INVENTORY_STAFF') NOT NULL,
      shift VARCHAR(100) NOT NULL,
      warehouseId INT,
      passwordHash VARCHAR(255) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS sessions (
      token VARCHAR(128) PRIMARY KEY,
      staffId VARCHAR(64) NOT NULL,
      expiresAt BIGINT NOT NULL,
      FOREIGN KEY (staffId) REFERENCES staff(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS products (
      id INT PRIMARY KEY,
      sku VARCHAR(64) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL,
      brand VARCHAR(100) NOT NULL,
      store VARCHAR(100) NOT NULL,
      category VARCHAR(100) NOT NULL,
      uom VARCHAR(20) NOT NULL,
      image VARCHAR(255) NOT NULL,
      reorderPoint INT NOT NULL,
      reorderQuantity INT NOT NULL,
      averageCost DECIMAL(12,2) NOT NULL,
      abc CHAR(1) NOT NULL,
      warehouseId INT NOT NULL,
      binCode VARCHAR(50) NOT NULL,
      lotNumber VARCHAR(100),
      expiryDate DATE,
      physical INT NOT NULL CHECK (physical >= 0),
      reserved INT NOT NULL CHECK (reserved >= 0),
      damaged INT NOT NULL CHECK (damaged >= 0)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS movements (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      reference VARCHAR(64) NOT NULL UNIQUE,
      type VARCHAR(50) NOT NULL,
      referenceType VARCHAR(50) NOT NULL,
      referenceNumber VARCHAR(64),
      productId INT NOT NULL,
      warehouseId INT NOT NULL,
      fromBin VARCHAR(50),
      toBin VARCHAR(50),
      quantityBefore INT NOT NULL,
      quantityDelta INT NOT NULL,
      quantityAfter INT NOT NULL,
      performedBy VARCHAR(100) NOT NULL,
      role VARCHAR(50) NOT NULL,
      createdAt DATETIME NOT NULL,
      notes TEXT,
      FOREIGN KEY (productId) REFERENCES products(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS reservations (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      reference VARCHAR(64) NOT NULL UNIQUE,
      referenceType VARCHAR(50) NOT NULL,
      productId INT NOT NULL,
      warehouseId INT NOT NULL,
      requested INT NOT NULL,
      reserved INT NOT NULL,
      status VARCHAR(20) NOT NULL,
      createdAt DATETIME NOT NULL,
      expiresAt DATETIME NOT NULL,
      FOREIGN KEY (productId) REFERENCES products(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS alerts (
      id BIGINT PRIMARY KEY AUTO_INCREMENT,
      reference VARCHAR(64) NOT NULL UNIQUE,
      productId INT NOT NULL,
      warehouseId INT NOT NULL,
      reorderPoint INT NOT NULL,
      available INT NOT NULL,
      status VARCHAR(20) NOT NULL,
      priority VARCHAR(20) NOT NULL,
      createdAt DATETIME NOT NULL,
      FOREIGN KEY (productId) REFERENCES products(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)
}

export async function seedTidbIfEmpty(): Promise<void> {
  const pool = getPool()
  const [staffRows] = await pool.execute('SELECT COUNT(*) as count FROM staff')
  const count = (staffRows as any[])[0].count

  if (count === 0) {
    const { seedDatabase } = await import('./seed')
    const { DEMO_ACCOUNTS, DEMO_PASSWORD } = await import('./seed')
    const { hashPassword } = await import('./password')
    const * as data from '@/lib/wms/data'

    await pool.execute('START TRANSACTION')
    try {
      // Insert staff
      for (const account of DEMO_ACCOUNTS) {
        await pool.execute(
          'INSERT INTO staff (id, email, name, role, shift, warehouseId, passwordHash) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [account.id, account.email, account.name, account.role, account.shift, account.warehouseId, hashPassword(DEMO_PASSWORD)]
        )
      }

      // Insert products
      for (const product of data.products) {
        await pool.execute(
          `INSERT INTO products (id, sku, name, brand, store, category, uom, image, reorderPoint, reorderQuantity, averageCost, abc, warehouseId, binCode, lotNumber, expiryDate, physical, reserved, damaged)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [product.id, product.sku, product.name, product.brand, product.store, product.category, product.uom, product.image,
           product.reorderPoint, product.reorderQuantity, product.averageCost, product.abc, product.warehouseId, product.binCode,
           product.lotNumber ?? null, product.expiryDate ?? null, product.physical, product.reserved, product.damaged]
        )
      }

      // Insert movements
      for (const movement of data.movements) {
        await pool.execute(
          `INSERT INTO movements (reference, type, referenceType, referenceNumber, productId, warehouseId, fromBin, toBin, quantityBefore, quantityDelta, quantityAfter, performedBy, role, createdAt, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [movement.reference, movement.type, movement.referenceType, movement.referenceNumber ?? null, movement.productId,
           movement.warehouseId, movement.fromBin ?? null, movement.toBin ?? null, movement.quantityBefore, movement.quantityDelta,
           movement.quantityAfter, movement.performedBy, movement.role, movement.createdAt, movement.notes ?? null]
        )
      }

      // Insert reservations
      for (const reservation of data.reservations) {
        await pool.execute(
          `INSERT INTO reservations (reference, referenceType, productId, warehouseId, requested, reserved, status, createdAt, expiresAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [reservation.reference, reservation.referenceType, reservation.productId, reservation.warehouseId,
           reservation.requested, reservation.reserved, reservation.status, reservation.createdAt, reservation.expiresAt]
        )
      }

      // Insert alerts
      for (const alert of data.alerts) {
        await pool.execute(
          `INSERT INTO alerts (reference, productId, warehouseId, reorderPoint, available, status, priority, createdAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [alert.reference, alert.productId, alert.warehouseId, alert.reorderPoint, alert.available, alert.status, alert.priority, alert.createdAt]
        )
      }

      await pool.execute('COMMIT')
    } catch (error) {
      await pool.execute('ROLLBACK')
      throw error
    }
  }
}

export async function closeTidbPool(): Promise<void> {
  if (globalForPool.tidbPool) {
    await globalForPool.tidbPool.end()
    globalForPool.tidbPool = undefined
  }
}