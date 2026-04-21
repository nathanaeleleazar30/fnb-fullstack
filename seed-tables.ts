import { config } from 'dotenv';
config({ path: '.env.local' });
import { db } from './lib/db';
import { tables } from './lib/schema';

async function checkDatabase() {
  const allTables = await db.select().from(tables);
  console.log("Tables in DB:", allTables);
  
  if (allTables.length === 0) {
    console.log("Seeding generic tables...");
    await db.insert(tables).values([
      { table_number: 1 },
      { table_number: 2 },
      { table_number: 3 },
      { table_number: 4 },
      { table_number: 5 },
    ]);
    console.log("Seeded 5 tables.");
  }
}

checkDatabase().catch(console.error).finally(() => process.exit(0));
