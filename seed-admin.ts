import { config } from 'dotenv';
config({ path: '.env.local' });
import { db } from './lib/db';
import { users } from './lib/schema';
import bcrypt from 'bcryptjs';

async function seedAdmin() {
  const existingAdmin = await db.query.users.findFirst({
    where: (u, { eq }) => eq(u.email, 'admin@resto.com'),
  });

  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash('admin123', 10);
    await db.insert(users).values({
      name: 'Administrator',
      email: 'admin@resto.com',
      password: passwordHash,
    });
    console.log("Admin user seeded: admin@resto.com / admin123");
  } else {
    console.log("Admin user already exists.");
  }
}

seedAdmin().catch(console.error).finally(() => process.exit(0));
