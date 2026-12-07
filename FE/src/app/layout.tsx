import type { Metadata } from "next";
import { Inter, Noto_Sans_Gujarati, Noto_Serif_Gujarati, Playfair_Display } from "next/font/google";
import { getDictionary } from "@/lib/lang";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair" });
const sansGu = Noto_Sans_Gujarati({ subsets: ["gujarati"], variable: "--font-sans-gu" });
const serifGu = Noto_Serif_Gujarati({ subsets: ["gujarati"], variable: "--font-serif-gu" });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getDictionary();
  return { title: t.salonName, description: t.hero.text };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang } = await getDictionary();
  const fonts = [inter, playfair, sansGu, serifGu].map((f) => f.variable).join(" ");
  return (
    <html lang={lang} className={fonts}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
