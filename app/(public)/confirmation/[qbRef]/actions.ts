"use server";

import { saveUpload } from "@/lib/uploads";
import { attachProofOfPayment } from "@/lib/bookings";

export async function uploadPop(
  fd: FormData
): Promise<{ ok: true } | { ok: false; error: string }> {
  const bookingId = String(fd.get("bookingId") ?? "");
  const file = fd.get("file") as File | null;

  if (!file || !file.size) return { ok: false, error: "No file provided." };
  if (file.size > 10 * 1024 * 1024) return { ok: false, error: "File too large (max 10 MB)." };

  try {
    const { url, filename } = await saveUpload(file, `pop/${bookingId}`);
    await attachProofOfPayment(bookingId, url, filename);
    return { ok: true };
  } catch {
    return { ok: false, error: "Upload failed. Please try again." };
  }
}
