import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ResumeFolio — Конструктор резюме A4 и портфолио",
  description:
    "AI-студия для создания, адаптации и векторного экспорта резюме формата A4 и персональных сайтов-портфолио.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
