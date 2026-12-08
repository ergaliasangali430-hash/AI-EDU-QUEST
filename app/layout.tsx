import type { Metadata } from "next";
import "./globals.css";
import "./journey.css";
import "./expedition.css";
export const metadata: Metadata = {
  title: "AI EDU QUEST · Цифровая грамотность",
  description: "Игровые миссии по цифровой грамотности для 3 класса.",
  icons: { icon: "/brand.svg" },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
