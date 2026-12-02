import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Nunito } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/providers";

const nunito = Nunito({ subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--font-nunito", weight: ["400", "600", "700", "800", "900"] });
const mono = JetBrains_Mono({ subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--font-jetbrains" });

export const metadata: Metadata = {
  title: "AI Edu Quest — информатиканы ойын арқылы оқыту",
  description: "Жасанды интеллект көмегімен информатиканы ойын арқылы оқыту платформасы: Quest, XP, жетістіктер, AI ассистент және мұғалімге арналған AI генератор.",
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = { themeColor: "#6d4aff", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="kk" className={`${nunito.variable} ${mono.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
