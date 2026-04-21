import postgres from 'postgres';
import { config } from 'dotenv';
config({ path: '.env.local' });

async function main() {
  console.log("Testing DIRECT_URL...");
  try {
    const url = process.env.DIRECT_URL || "";
    console.log("URL:", url.replace(/:[^:@]+@/, ":****@"));
    const sql = postgres(url);
    const result = await sql`SELECT 1 as "result"`;
    console.log("DIRECT_URL Connection successful:", result);
    sql.end();
  } catch (err) {
    console.error("DIRECT_URL Connection error:", err);
  }

  console.log("Testing DATABASE_URL...");
  try {
    const url = process.env.DATABASE_URL || "";
    console.log("URL:", url.replace(/:[^:@]+@/, ":****@"));
    const sql = postgres(url, { prepare: false });
    const result = await sql`SELECT 1 as "result"`;
    console.log("DATABASE_URL Connection successful:", result);
    sql.end();
  } catch (err) {
    console.error("DATABASE_URL Connection error:", err);
  }
}

main();
