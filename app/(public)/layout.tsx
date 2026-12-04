import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Qhanolla Lodge", template: "%s | Qhanolla Lodge" },
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
          <span className="text-lg font-semibold text-[var(--accent)]">Qhanolla Lodge</span>
        </div>
      </header>
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-8">{children}</main>
      <footer className="border-t border-[var(--border)] text-center text-xs text-[var(--muted)] py-4">
        © {new Date().getFullYear()} Qhanolla Lodge
      </footer>
    </div>
  );
}
