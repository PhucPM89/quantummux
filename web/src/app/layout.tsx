import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "QuantumMux — Post-quantum custody, proven on Stellar",
  description:
    "One Soroban vault protects 2⁶⁴ Stellar accounts with native NIST FIPS-204 ML-DSA-65 verification. Zero per-user contract deploy. Live on Stellar Protocol 30 Testnet.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen bg-[#060709] text-[#0b0d11] antialiased selection:bg-sky-400/25 selection:text-white">
        {children}
      </body>
    </html>
  );
}
