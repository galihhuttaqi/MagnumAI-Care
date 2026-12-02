import type { Metadata } from "next";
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
  title: "MagnumAI Care — PT Magnum Sentosa",
  description:
    "Platform Otomatisasi Layanan Pelanggan Berbasis Kecerdasan Buatan (AI) & Cloud — PT Magnum Sentosa.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#0a0f0f] text-zinc-100`}
      >
        {children}
      </body>
    </html>
  );
}
