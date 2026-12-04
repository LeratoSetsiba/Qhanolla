import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { getRoomById, getRoomPhotos } from "@/lib/rooms";
import RoomEditForm from "./RoomEditForm";
import RoomPhotoManager from "./RoomPhotoManager";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Room" };

export default async function RoomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [room, photos] = await Promise.all([getRoomById(id), getRoomPhotos(id)]);
  if (!room) notFound();

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/admin/rooms" className="text-sm text-[var(--muted)] hover:text-[var(--fg)]">
          ← Rooms
        </Link>
        <h1 className="text-xl font-bold">{room.name}</h1>
      </div>

      <RoomEditForm room={room} />

      <div className="mt-8">
        <h2 className="font-semibold mb-3">Photos</h2>
        <RoomPhotoManager roomId={room.id} photos={photos} />
      </div>
    </div>
  );
}
