"use client";

import { useEffect, useState } from "react";
import { DEPLOYMENT } from "@/lib/deployment";

interface MainnetExposureData {
  network: string;
  address: string;
  existsOnMainnet: boolean;
  day0PubkeyExposed: boolean;
  rawEd25519PubkeyHex: string;
  whyExposed: string;
  xlmBalance: number;
  usdcBalance: number;
  otherAssetsCount: number;
  signersCount: number;
  sequence: string;
  riskLevel: string;
  mainnetLedger: number | null;
  mainnetProtocolVersion: number;
  error?: string;
}

const PRESETS = [
  {
    name: "SDF Enterprise Fund",
    tag: "4.04B XLM",
    address: "GDUY7J7A33TQWOSOQGDO776GGLM3UQERL4J3SPT56F6YS4ID7MLDERI4",
  },
  {
    name: "Binance Stellar Hot",
    tag: "Single Signer",
    address: "GABFQIK63R2NETJM7T673EAMZN4RJLLGP3OFUEJU5SZVTGWUKULZJNL6",
  },
  {
    name: "Circle USDC Issuer",
    tag: "Stablecoin",
    address: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
  },
  {
    name: "Coinbase Stellar Hot",
    tag: "Single Signer",
    address: "GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37",
  },
];

export default function MainnetXRayView() {
  const [address, setAddress] = useState(PRESETS[0].address);
  const [data, setData] = useState<MainnetExposureData | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedBadge, setCopiedBadge] = useState(false);

  async function scan(target: string) {
    setLoading(true);
    try {
      const r = await fetch(`/api/mainnet/exposure?address=${encodeURIComponent(target.trim())}`, {
        cache: "no-store",
      });
      setData(await r.json());
    } catch (e) {
      setData({ error: e instanceof Error ? e.message : "Scan failed" } as MainnetExposureData);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    scan(PRESETS[0].address);
  }, []);

  const badgeUrl = `https://quantummux.vercel.app/api/quantum-badge/${data?.address ?? address}`;
  const badgeMd = `[![QuantumMux Exposure](${badgeUrl})](https://quantummux.vercel.app)`;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-800 bg-[#0b0d12] p-6 sm:p-8 text-zinc-100">
        <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-rose-400">
          Live Stellar Public Mainnet · Day-0 Quantum Exposure X-Ray
        </div>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-white">
          Every Stellar G... address leaks its raw Ed25519 public key on Day 0.
        </h2>
        <p className="mt-2 text-sm text-zinc-400 max-w-3xl">
          Unlike Bitcoin (P2PKH hash) or Ethereum (Keccak-256 hash), Stellar SEP-23 <code className="text-zinc-200">G...</code>{" "}
          addresses ARE the raw 32-byte Ed25519 public key. Even cold treasuries that have never sent a single transaction
          sit publicly exposed on Mainnet right now. Inspect any live Mainnet account below:
        </p>

        {/* Presets */}
        <div className="mt-5 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.address}
              type="button"
              onClick={() => {
                setAddress(p.address);
                scan(p.address);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-mono transition ${
                address === p.address
                  ? "border-sky-400 bg-sky-500/15 text-white"
                  : "border-zinc-800 bg-[#060709] text-zinc-400 hover:text-white hover:border-zinc-600"
              }`}
            >
              {p.name} <span className="text-zinc-500">· {p.tag}</span>
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            scan(address);
          }}
          className="mt-4 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Paste any Stellar Mainnet G... address"
            aria-label="Stellar Mainnet G address"
            className="flex-1 rounded-lg border border-zinc-800 bg-[#060709] px-3.5 py-2.5 font-mono text-xs sm:text-sm text-zinc-100 focus:border-sky-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50 transition"
          >
            {loading ? "Querying Mainnet..." : "Scan Mainnet Account"}
          </button>
        </form>

        {/* Results */}
        {data?.error ? (
          <div className="mt-5 rounded-xl border border-rose-500/40 bg-rose-950/25 p-4 text-xs font-mono text-rose-200">
            {data.error}
          </div>
        ) : data ? (
          <div className="mt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-rose-500/35 bg-rose-950/20 p-4">
                <div className="text-[10px] font-mono uppercase tracking-widest text-rose-300">Exposure Status</div>
                <div className="mt-1 text-lg font-mono font-semibold text-rose-400">
                  {data.riskLevel} · DAY-0
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5">0% Post-Quantum</div>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-[#060709] p-4">
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Live Mainnet XLM</div>
                <div className="mt-1 text-lg font-mono font-semibold text-white">
                  {data.xlmBalance.toLocaleString("en-US", { maximumFractionDigits: 1 })} XLM
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5">
                  USDC: {data.usdcBalance.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-[#060709] p-4">
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Ed25519 Signers</div>
                <div className="mt-1 text-lg font-mono font-semibold text-white">
                  {data.signersCount.toLocaleString("en-US")} key{data.signersCount === 1 ? "" : "s"}
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5">
                  {data.signersCount === 1 ? "Single-key instant drain" : "All Ed25519 exposed"}
                </div>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-[#060709] p-4">
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Mainnet Ledger</div>
                <div className="mt-1 text-lg font-mono font-semibold text-sky-400">
                  #{data.mainnetLedger ? data.mainnetLedger.toLocaleString("en-US") : "LIVE"}
                </div>
                <div className="text-[11px] text-zinc-400 mt-0.5">Protocol {data.mainnetProtocolVersion}</div>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-[#060709] p-4 font-mono text-xs space-y-2">
              <div className="text-[10px] uppercase tracking-widest text-rose-400">
                Extracted Raw 32-Byte Ed25519 Public Key (Embedded Directly in G... StrKey)
              </div>
              <div className="text-rose-200 break-all">{data.rawEd25519PubkeyHex}</div>
              <div className="text-zinc-400 font-sans pt-1">{data.whyExposed}</div>
            </div>

            {/* Live SVG README Badge Preview */}
            <div className="rounded-xl border border-zinc-800 bg-[#060709] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                  Live Embeddable Quantum Status Badge API (/api/quantum-badge/[address])
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/quantum-badge/${data.address}?xlm=${encodeURIComponent(String(Math.round(data.xlmBalance)))}`}
                    alt="Exposed G... Badge"
                    className="h-[22px] w-auto rounded"
                  />
                  <span className="text-xs text-zinc-500 font-mono">vs after QuantumMux:</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/quantum-badge/${DEPLOYMENT.contracts.quantumMux.contractId}`}
                    alt="Protected QuantumMux Badge"
                    className="h-[22px] w-auto rounded"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(badgeMd);
                  setCopiedBadge(true);
                  setTimeout(() => setCopiedBadge(false), 1800);
                }}
                className="rounded-lg border border-zinc-700 px-3.5 py-2 text-xs font-mono text-zinc-200 hover:bg-zinc-800 transition whitespace-nowrap"
              >
                {copiedBadge ? "Copied Badge Markdown" : "Copy README Badge"}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
