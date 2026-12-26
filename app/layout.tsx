import type { Metadata, Viewport } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import { Analytics } from "@/components/layout/Analytics";
import { DeadlineBanner } from "@/components/layout/DeadlineBanner";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "TryoutApp | Latihan SKD CPNS 2026",
  description:
    "Latihan tryout SKD CPNS (TWK, TIU, TKP) dengan sistem seperti CAT BKN, lengkap dengan pembahasan dan cara cepat.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#16A34A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${outfit.variable} ${jakarta.variable}`}>
      <body>
        <DeadlineBanner />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
