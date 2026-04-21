import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { config } from 'dotenv';
config({ path: '.env.local' });

async function runMigrate() {
  console.log("Starting migrations...");
  const url = process.env.DIRECT_URL || "";
  if (!url) {
    throw new Error("DIRECT_URL is not set");
  }
  
  // Use a separate postgres connection for migration
  const migrationClient = postgres(url, { max: 1 });
  const db = drizzle(migrationClient);

  try {
    await migrate(db, { migrationsFolder: './drizzle' });
    console.log("✅ Migrations applied successfully!");
  } catch (error) {
    console.error("❌ Migration failed:", error);
  } finally {
    await migrationClient.end();
    console.log("Connection closed.");
  }
}

runMigrate();
