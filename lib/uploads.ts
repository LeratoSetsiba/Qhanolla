import fs from "fs";
import path from "path";
import crypto from "crypto";

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? path.join(process.cwd(), "uploads");

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export async function saveUpload(
  file: File,
  subfolder: string
): Promise<{ url: string; filename: string }> {
  const dir = path.join(UPLOAD_DIR, subfolder);
  ensureDir(dir);

  const ext = path.extname(file.name).toLowerCase() || ".bin";
  const filename = `${crypto.randomUUID()}${ext}`;
  const filepath = path.join(dir, filename);

  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(filepath, buffer);

  return {
    url: `/uploads/${subfolder}/${filename}`,
    filename: file.name,
  };
}

export async function deleteUpload(url: string): Promise<void> {
  const rel = url.replace(/^\/uploads\//, "");
  const filepath = path.join(UPLOAD_DIR, rel);
  try {
    fs.unlinkSync(filepath);
  } catch {
    // ignore missing files
  }
}
