import type { Metadata } from "next";
import {
  Golos_Text,
  IBM_Plex_Mono,
  Manrope,
  PT_Sans,
  PT_Serif,
} from "next/font/google";
import "./globals.css";

const golosText = Golos_Text({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-golos",
  display: "swap",
});

const ptSans = PT_Sans({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "700"],
  variable: "--font-pt-sans",
  display: "swap",
});

const ptSerif = PT_Serif({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "700"],
  variable: "--font-pt-serif",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ResumeFolio — Конструктор резюме A4 и сайтов-портфолио",
  description:
    "AI-студия для создания, адаптации под вакансии и векторного экспорта резюме формата A4 и персональных сайтов-портфолио.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ru"
      className={`${golosText.variable} ${ptSans.variable} ${ptSerif.variable} ${manrope.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-screen antialiased selection:bg-[var(--rf-accent-soft)] selection:text-[var(--rf-ink)]">
        {children}
      </body>
    </html>
  );
}
