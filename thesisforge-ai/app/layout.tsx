import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ThesisForge AI — Autonomous Multi-Agent Equity Research",
  description:
    "Give it a ticker. A panel of AI analyst agents pulls real fundamentals, debates the bull case vs. the bear case, fact-checks itself, and hands you a scored, data-backed investment thesis.",
  keywords: [
    "stock analysis",
    "AI equity research",
    "investment thesis",
    "multi-agent AI",
    "growth potential score",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col relative overflow-x-hidden">
        {/* Background orbs for ambient glow */}
        <div className="bg-orb bg-orb-1" />
        <div className="bg-orb bg-orb-2" />
        <div className="bg-orb bg-orb-3" />

        <main className="relative z-10 flex-1">{children}</main>
      </body>
    </html>
  );
}
