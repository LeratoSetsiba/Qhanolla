"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { RoomPhoto } from "@/lib/types";
import { addPhotosAction, setCoverAction, deletePhotoAction } from "./actions";

export default function RoomPhotoManager({
  roomId,
  photos,
}: {
  roomId: string;
  photos: RoomPhoto[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;
    setError(null);
    const fd = new FormData();
    fd.set("roomId", roomId);
    for (const file of files) fd.append("files", file);

    startTransition(async () => {
      const result = await addPhotosAction(fd);
      if (!result.ok) setError(result.error);
      else { e.target.value = ""; router.refresh(); }
    });
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-4">
        {photos.map((p) => (
          <div key={p.id} className="relative group w-28 h-20 rounded overflow-hidden border border-[var(--border)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.url} alt="" className="w-full h-full object-cover" />
            {p.is_cover && (
              <span className="absolute top-1 left-1 text-xs bg-[var(--accent)] text-white px-1 rounded">Cover</span>
            )}
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-1 transition-opacity">
              {!p.is_cover && (
                <button
                  onClick={() => startTransition(async () => { await setCoverAction(p.id, roomId); router.refresh(); })}
                  className="text-xs text-white bg-[var(--accent)] px-1.5 py-0.5 rounded"
                >
                  Set cover
                </button>
              )}
              <button
                onClick={() => startTransition(async () => { await deletePhotoAction(p.id); router.refresh(); })}
                className="text-xs text-white bg-[var(--bad)] px-1.5 py-0.5 rounded"
              >
                Del
              </button>
            </div>
          </div>
        ))}
      </div>

      <label className="inline-flex items-center gap-2 cursor-pointer text-sm text-[var(--accent)] hover:underline">
        <input
          type="file"
          multiple
          accept="image/*"
          className="sr-only"
          onChange={handleUpload}
          disabled={pending}
        />
        {pending ? "Uploading…" : "+ Add photos"}
      </label>
      {error && <p className="text-sm text-[var(--bad)] mt-1">{error}</p>}
    </div>
  );
}
