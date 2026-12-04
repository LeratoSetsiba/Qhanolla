import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { pool } from "./db";
import { SESSION_COOKIE, SESSION_TTL_DAYS } from "./constants";
import type { AdminUser } from "./types";

export async function verifyAdminCredentials(
  username: string,
  password: string
): Promise<AdminUser | null> {
  const { rows } = await pool.query<AdminUser & { password_hash: string }>(
    "SELECT id, username, display_name, password_hash, created_at FROM admin_users WHERE username = $1",
    [username]
  );
  const admin = rows[0];
  if (!admin) return null;
  const ok = await bcrypt.compare(password, admin.password_hash);
  if (!ok) return null;
  const { password_hash: _, ...safe } = admin;
  return safe;
}

export async function createAdminSession(adminId: string): Promise<string> {
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO admin_sessions (admin_id, expires_at)
     VALUES ($1, NOW() + INTERVAL '${SESSION_TTL_DAYS} days')
     RETURNING id`,
    [adminId]
  );
  return rows[0].id;
}

export async function destroyAdminSession(sessionId: string): Promise<void> {
  await pool.query("DELETE FROM admin_sessions WHERE id = $1", [sessionId]);
}

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  const jar = await cookies();
  const sessionId = jar.get(SESSION_COOKIE)?.value;
  if (!sessionId) return null;

  const { rows } = await pool.query<AdminUser>(
    `SELECT au.id, au.username, au.display_name, au.created_at
     FROM admin_sessions s
     JOIN admin_users au ON au.id = s.admin_id
     WHERE s.id = $1 AND s.expires_at > NOW()`,
    [sessionId]
  );
  return rows[0] ?? null;
}

export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
