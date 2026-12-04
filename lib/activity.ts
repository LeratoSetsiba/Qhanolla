import { pool } from "./db";
import type { ActivityEntry } from "./types";

export async function logActivity(
  adminId: string,
  action: string,
  details?: string,
  entityId?: string
): Promise<void> {
  await pool.query(
    `INSERT INTO activity_log (admin_id, action, details, entity_id)
     VALUES ($1, $2, $3, $4)`,
    [adminId, action, details ?? null, entityId ?? null]
  );
}

export async function getActivityLog(limit = 100, offset = 0): Promise<ActivityEntry[]> {
  const { rows } = await pool.query<ActivityEntry>(
    `SELECT al.id, al.admin_id, au.display_name AS admin_name,
            al.action, al.details, al.entity_id, al.created_at
     FROM activity_log al
     JOIN admin_users au ON au.id = al.admin_id
     ORDER BY al.created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return rows;
}

export async function getActivityForEntity(entityId: string): Promise<ActivityEntry[]> {
  const { rows } = await pool.query<ActivityEntry>(
    `SELECT al.id, al.admin_id, au.display_name AS admin_name,
            al.action, al.details, al.entity_id, al.created_at
     FROM activity_log al
     JOIN admin_users au ON au.id = al.admin_id
     WHERE al.entity_id = $1
     ORDER BY al.created_at DESC`,
    [entityId]
  );
  return rows;
}
