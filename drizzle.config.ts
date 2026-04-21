import { defineConfig } from 'drizzle-kit'
import { config } from 'dotenv'
config({ path: '.env.local' })

export default defineConfig({
  schema:    './lib/schema.ts',
  out:       './drizzle',
  dialect:   'postgresql',
  dbCredentials: {
    // Use DIRECT_URL for migrations (bypasses PgBouncer)
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL!,
  },
})
