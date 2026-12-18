import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuantumMux v2.3 — Protocol 30 CAP-84 W... & CAP-87 ML-DSA-65 Vault",
  description:
    "Zero-Deploy Post-Quantum Omnibus Vault & Institutional Sub-Account Router powered by Stellar Protocol 30 (CAP-84 Muxed Contract Addresses + CAP-87 Native NIST FIPS-204 ML-DSA-65).",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased selection:bg-sky-500/30 selection:text-sky-200 grid-bg">
        {children}
      </body>
    </html>
  );
}
