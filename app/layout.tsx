import type { Metadata } from "next";
import { Inter, Outfit, Instrument_Serif, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./auth.css";
import "./scale.css";
import "./live.css";
import "./resources.css";
import "./menus.css";
import "./diagnostics.css";
import "./graph-polish.css";
import "./thumbnail-fix.css";

const geistSans = Outfit({
  variable: "--font-ui",
  subsets: ["latin"],
});
const display = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});
const nodeFont = Inter({variable:"--font-node",subsets:["latin"]});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LearnSpace — Build a learning path you can follow",
  description: "Turn any learning goal into an editable visual roadmap with resources, projects, notes, tasks, and meaningful progress.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${display.variable} ${nodeFont.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
