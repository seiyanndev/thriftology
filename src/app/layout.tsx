import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Thriftology — Reseller studio",
    template: "%s | Thriftology",
  },
  description:
    "Know what it's worth before you buy it. Identify, price, and manage your thrift finds with Thriftology.",
  applicationName: "Thriftology",
  // Home-screen behaviour on iPhone and iPad (the icon comes from app/apple-icon.tsx).
  appleWebApp: { capable: true, title: "Thriftology", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#f7f8f6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
