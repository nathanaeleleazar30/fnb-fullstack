import { drizzle } from 'drizzle-orm/mysql2'
import mysql from 'mysql2/promise'
import * as schema from './schema'

// Singleton database connection for Next.js (prevents hot-reload issues)
const globalForDb = globalThis as unknown as {
  connection: mysql.Pool | undefined
}

const connection =
  globalForDb.connection ??
  mysql.createPool({
    uri: process.env.DATABASE_URL || 'mysql://root:@127.0.0.1:3306/fnb_db',
    waitForConnections: true,
    connectionLimit: 10,
  })

if (process.env.NODE_ENV !== 'production') globalForDb.connection = connection

export const db = drizzle(connection, { schema, mode: 'default' })
