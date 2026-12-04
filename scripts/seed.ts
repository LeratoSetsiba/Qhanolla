import "dotenv/config";
import bcrypt from "bcryptjs";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function seed() {
  const username = process.env.SEED_ADMIN_USERNAME ?? "admin";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "changeme";
  const displayName = process.env.SEED_ADMIN_NAME ?? "Administrator";

  const hash = await bcrypt.hash(password, 12);

  await pool.query(
    `INSERT INTO admin_users (username, display_name, password_hash)
     VALUES ($1, $2, $3)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [username, displayName, hash]
  );

  console.log(`Seeded admin user: ${username}`);
  await pool.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
