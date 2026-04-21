import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

// Singleton database connection for Next.js (prevents hot-reload issues)
const globalForDb = globalThis as unknown as {
  connection: postgres.Sql | undefined
}

const connection =
  globalForDb.connection ??
  postgres(process.env.DATABASE_URL!, {
    max: 10,
    // Required for Supabase connection pooling (PgBouncer)
    prepare: false,
  })

if (process.env.NODE_ENV !== 'production') globalForDb.connection = connection

export const db = drizzle(connection, { schema })
