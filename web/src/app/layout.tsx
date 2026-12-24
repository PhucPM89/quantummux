import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://quantummux.vercel.app"),
  title: "QuantumMux v3.0 — Self-Defending Post-Quantum Protocol on Stellar",
  description:
    "Live Published-Key Breach Honeypot, Zero-Oracle NUMS Proof-of-Shor Circuit Breaker, Stellar Mainnet Day-0 G... Exposure X-Ray, and 1,024x Grover-Safe PQ Merkle Clearing on Protocol 30.",
  openGraph: {
    title: "QuantumMux v3.0 — Here Is Our Live Private Key. Try To Steal The Vault.",
    description:
      "Live Published-Key Honeypot + Zero-Oracle Proof-of-Shor Canary + Mainnet Day-0 G... Exposure X-Ray + 1,024x PQ Merkle Compression on Stellar Protocol 30.",
    images: [{ url: "/og-poster.jpg", width: 1408, height: 768, alt: "QuantumMux v3.0 Keynote Poster" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "QuantumMux v3.0 — Self-Defending Post-Quantum Protocol on Stellar",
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
