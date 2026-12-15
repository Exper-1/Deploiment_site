import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DINO//RUSH — Survivre au désert",
  description: "Une course infinie en 3D, des boss et une seule règle : foncer.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
