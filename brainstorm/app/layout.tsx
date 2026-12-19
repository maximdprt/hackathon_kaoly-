import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-plex" });

export const metadata: Metadata = {
  title: "Brévane 2.0 · brainstorm",
  description: "Salle de brainstorm pour le Kaoly Hackathon",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr" className={plex.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
