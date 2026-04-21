import { config } from 'dotenv';
config({ path: '.env.local' });
import { db } from './lib/db';
import { users } from './lib/schema';

async function verify() {
  const allUsers = await db.select().from(users);
  console.log("Users in DB:", allUsers.map(u => ({ id: u.id, email: u.email })));
}

verify().catch(console.error).finally(() => process.exit(0));
