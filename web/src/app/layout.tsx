import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://quantummux.vercel.app"),
  title: "QuantumMux — Post-quantum custody, proven on Stellar",
  description:
    "One Soroban vault protects 2⁶⁴ Stellar accounts with native NIST FIPS-204 ML-DSA-65 verification. Zero per-user contract deploy. Live on Stellar Protocol 30 Testnet.",
  openGraph: {
    title: "QuantumMux — Post-quantum custody, proven on Stellar",
    description:
      "One 52 KB Soroban vault protects 2⁶⁴ Stellar accounts with native NIST ML-DSA-65 verification. Zero per-user deploy cost.",
    images: [{ url: "/og-poster.jpg", width: 1408, height: 768, alt: "QuantumMux Keynote Poster" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "QuantumMux — Post-quantum custody, proven on Stellar",
    images: ["/og-poster.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#060709] text-[#0b0d11] antialiased selection:bg-sky-400/25 selection:text-white">
        {children}
      </body>
    </html>
  );
}
