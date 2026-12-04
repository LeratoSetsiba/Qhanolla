"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/admin",           label: "Dashboard" },
  { href: "/admin/bookings",  label: "Bookings" },
  { href: "/admin/occupancy", label: "Occupancy" },
  { href: "/admin/roster",    label: "Roster" },
  { href: "/admin/rooms",     label: "Rooms" },
  { href: "/admin/activity",  label: "Activity log" },
];

export default function AdminNav({ adminName }: { adminName: string }) {
  const path = usePathname();

  return (
    <nav className="flex items-center gap-1 px-4 py-3 border-b border-[var(--border)] bg-[var(--surface)] text-sm flex-wrap">
      <span className="font-semibold text-[var(--accent)] mr-3">Qhanolla</span>
      {NAV.map(({ href, label }) => {
        const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`px-3 py-1.5 rounded transition-colors ${
              active
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--border)]"
            }`}
          >
            {label}
          </Link>
        );
      })}
      <div className="ml-auto flex items-center gap-3 text-[var(--muted)]">
        <span className="hidden sm:inline">{adminName}</span>
        <form action="/admin/logout" method="POST">
          <button
            type="submit"
            className="text-[var(--muted)] hover:text-[var(--bad)] transition-colors"
          >
            Sign out
          </button>
        </form>
      </div>
    </nav>
  );
}
