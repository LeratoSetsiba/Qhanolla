"use server";

import { requireAdmin } from "@/lib/auth";
import { updateRoom, addRoomPhotos, setCoverPhoto, deleteRoomPhoto } from "@/lib/rooms";
import { logActivity } from "@/lib/activity";
import { saveUpload } from "@/lib/uploads";

export async function updateRoomAction(
  roomId: string,
  fd: FormData
): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = await requireAdmin();

  const data = {
    code:        String(fd.get("code") ?? "").trim(),
    name:        String(fd.get("name") ?? "").trim(),
    capacity:    parseInt(String(fd.get("capacity") ?? "1"), 10),
    description: String(fd.get("description") ?? "").trim() || undefined,
    staff_notes: String(fd.get("staff_notes") ?? "").trim() || undefined,
  };

  if (!data.code || !data.name || isNaN(data.capacity)) {
    return { ok: false, error: "Missing required fields." };
  }

  try {
    await updateRoom(roomId, data);
    await logActivity(admin.id, "room_edited", data.name, roomId);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to update room." };
  }
}

export async function addPhotosAction(
  fd: FormData
): Promise<{ ok: true } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  const roomId = String(fd.get("roomId") ?? "");
  const files = fd.getAll("files") as File[];

  if (!files.length) return { ok: false, error: "No files." };

  try {
    const urls: string[] = [];
    for (const file of files) {
      const { url } = await saveUpload(file, `rooms/${roomId}`);
      urls.push(url);
    }
    await addRoomPhotos(roomId, urls);
    await logActivity(admin.id, "room_photo_added", `${files.length} photo(s)`, roomId);
    return { ok: true };
  } catch {
    return { ok: false, error: "Upload failed." };
  }
}

export async function setCoverAction(photoId: string, roomId: string) {
  const admin = await requireAdmin();
  await setCoverPhoto(photoId, roomId);
  await logActivity(admin.id, "cover_changed", undefined, roomId);
}

export async function deletePhotoAction(photoId: string) {
  const admin = await requireAdmin();
  await deleteRoomPhoto(photoId);
  await logActivity(admin.id, "room_photo_removed", undefined, photoId);
}
