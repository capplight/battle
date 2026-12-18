import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Рэп-баттл", description: "ИИ пишет рэп-баттл для Suno" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0d0d12" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
