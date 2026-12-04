import type { Metadata } from "next";
import { getActivityLog } from "@/lib/activity";
import { ACTIVITY_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Activity log" };

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(0, parseInt(sp.page ?? "0", 10));
  const limit = 50;
  const entries = await getActivityLog(limit, page * limit);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4">Activity log</h1>

      {!entries.length ? (
        <p className="text-sm text-[var(--muted)]">No activity yet.</p>
      ) : (
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="text-left text-xs text-[var(--muted)] border-b border-[var(--border)]">
              <th className="pb-2 pr-4">When</th>
              <th className="pb-2 pr-4">Admin</th>
              <th className="pb-2 pr-4">Action</th>
              <th className="pb-2">Details</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.id} className="border-b border-[var(--border)]">
                <td className="py-2 pr-4 text-[var(--muted)] whitespace-nowrap text-xs">
                  {new Date(e.created_at).toLocaleString()}
                </td>
                <td className="py-2 pr-4 font-medium whitespace-nowrap">{e.admin_name}</td>
                <td className="py-2 pr-4">{ACTIVITY_LABELS[e.action] ?? e.action}</td>
                <td className="py-2 text-[var(--muted)] text-xs">{e.details ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
