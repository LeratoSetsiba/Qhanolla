import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Qhanolla Lodge", template: "%s | Qhanolla Lodge" },
  description: "Qhanolla Lodge management system",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
