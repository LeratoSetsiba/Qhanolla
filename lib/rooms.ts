import { pool } from "./db";
import type { Room, RoomPhoto } from "./types";

export async function getAllRooms(): Promise<Room[]> {
  const { rows } = await pool.query<Room>(
    "SELECT * FROM rooms ORDER BY sort_order, name"
  );
  return rows;
}

export async function listRoomsWithCover(): Promise<(Room & { cover_url: string | null })[]> {
  const { rows } = await pool.query<Room & { cover_url: string | null }>(
    `SELECT r.*, rp.url AS cover_url
     FROM rooms r
     LEFT JOIN room_photos rp ON rp.room_id = r.id AND rp.is_cover = TRUE
     ORDER BY r.sort_order, r.name`
  );
  return rows;
}

export async function getRoomById(id: string): Promise<Room | null> {
  const { rows } = await pool.query<Room>("SELECT * FROM rooms WHERE id = $1", [id]);
  return rows[0] ?? null;
}

export async function getRoomsByIds(ids: string[]): Promise<Room[]> {
  if (!ids.length) return [];
  const { rows } = await pool.query<Room>(
    "SELECT * FROM rooms WHERE id = ANY($1::uuid[])",
    [ids]
  );
  return rows;
}

export async function createRoom(data: {
  code: string;
  name: string;
  capacity: number;
  description?: string;
  sort_order?: number;
}): Promise<Room> {
  const { rows } = await pool.query<Room>(
    `INSERT INTO rooms (code, name, capacity, description, sort_order)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.code, data.name, data.capacity, data.description ?? null, data.sort_order ?? 0]
  );
  return rows[0];
}

export async function updateRoom(
  id: string,
  data: Partial<Pick<Room, "code" | "name" | "capacity" | "description" | "staff_notes" | "sort_order" | "maintenance_note">>
): Promise<Room | null> {
  const fields = Object.keys(data) as (keyof typeof data)[];
  if (!fields.length) return getRoomById(id);

  const setClauses = fields.map((f, i) => `${f} = $${i + 2}`).join(", ");
  const values = fields.map((f) => data[f]);

  const { rows } = await pool.query<Room>(
    `UPDATE rooms SET ${setClauses} WHERE id = $1 RETURNING *`,
    [id, ...values]
  );
  return rows[0] ?? null;
}

export async function setRoomInService(id: string, inService: boolean): Promise<void> {
  await pool.query("UPDATE rooms SET in_service = $2 WHERE id = $1", [id, inService]);
}

export async function getRoomPhotos(roomId: string): Promise<RoomPhoto[]> {
  const { rows } = await pool.query<RoomPhoto>(
    "SELECT * FROM room_photos WHERE room_id = $1 ORDER BY is_cover DESC, created_at",
    [roomId]
  );
  return rows;
}

export async function addRoomPhotos(roomId: string, urls: string[]): Promise<RoomPhoto[]> {
  if (!urls.length) return [];
  const values = urls.map((url, i) => `($1, $${i + 2})`).join(", ");
  const { rows } = await pool.query<RoomPhoto>(
    `INSERT INTO room_photos (room_id, url) VALUES ${values} RETURNING *`,
    [roomId, ...urls]
  );
  return rows;
}

export async function setCoverPhoto(photoId: string, roomId: string): Promise<void> {
  await pool.query("UPDATE room_photos SET is_cover = FALSE WHERE room_id = $1", [roomId]);
  await pool.query("UPDATE room_photos SET is_cover = TRUE WHERE id = $1", [photoId]);
}

export async function deleteRoomPhoto(photoId: string): Promise<void> {
  await pool.query("DELETE FROM room_photos WHERE id = $1", [photoId]);
}
