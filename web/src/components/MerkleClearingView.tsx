"use client";

import { useEffect, useState } from "react";
import { DEPLOYMENT, formatXlm } from "@/lib/deployment";

interface MerkleLeafState {
  batchId: number;
  merkleRootHex: string;
  totalAmountStroops: string;
  remainingAmountStroops: string;
  leafCount: number;
  claimedCount: number;
  leafIndex: number;
  recipient: string;
  leafAmountStroops: string;
  isClaimed: boolean;
  proofDepth: number;
  proofBytes: number;
  proofHex: string[];
  error?: string;
}

interface ClaimResult {
  claimed?: boolean;
  rejectedOnChain?: boolean;
  rpcError?: string;
  leafIndex?: number;
  recipient?: string;
  proofBytes?: number;
  mlDsaSignaturesUsedOnClaim?: number;
  txHash?: string;
  ledger?: number;
  explorerUrl?: string;
  claimedCount?: number;
  remainingAmountStroops?: string;
  error?: string;
}

export default function MerkleClearingView() {
  const [leafIndex, setLeafIndex] = useState(3);
  const [state, setState] = useState<MerkleLeafState | null>(null);
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimResult, setClaimResult] = useState<ClaimResult | null>(null);

  async function inspectLeaf(idx: number) {
    setLoading(true);
    setClaimResult(null);
    try {
      const r = await fetch(`/api/testnet/merkle-claim?leaf=${idx}`, { cache: "no-store" });
      setState(await r.json());
    } catch (e) {
      setState({ error: e instanceof Error ? e.message : "Failed loading leaf" } as MerkleLeafState);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    inspectLeaf(3);
  }, []);

  async function submitClaim() {
    setClaiming(true);
    setClaimResult(null);
    try {
      const r = await fetch("/api/testnet/merkle-claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leafIndex }),
      });
      const d = (await r.json()) as ClaimResult;
      setClaimResult(d);
      await inspectLeaf(leafIndex);
    } catch (e) {
      setClaimResult({ error: e instanceof Error ? e.message : "Claim failed" });
    } finally {
      setClaiming(false);
    }
  }

  const commitTx = DEPLOYMENT.transactions.find((t) => t.method === "commit_pq_merkle_batch");

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-800 bg-[#0b0d12] p-6 sm:p-8 text-zinc-100">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-emerald-400">
              1,024× Grover-Safe Post-Quantum Signature Compression
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-white">
              1 ML-DSA-65 signature. 1,024 zero-reserve W... payouts.
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Every other PQ vault pays <span className="text-rose-300 font-mono">3,309 bytes</span> on EVERY payout
              (<span className="text-rose-300 font-mono">3.39 MB</span> for 1,024 employees). QuantumMux v3.0 commits a
              domain-separated (<code className="text-zinc-200">0x00 / 0x01</code>) SHA-256 Merkle root under ONE single
              ML-DSA-65 signature — compressing PQ signature overhead to{" "}
              <span className="text-emerald-400 font-mono font-semibold">3.23 bytes / recipient (1,024×)</span>. Every
              claim is pure 128-bit Grover-safe SHA-256 with bit-packed <code className="text-zinc-200">u128</code>{" "}
              double-claim defense!
            </p>
          </div>
          {commitTx && (
            <a
              href={commitTx.explorerUrl}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-3 text-right hover:bg-emerald-950/40 transition"
            >
              <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-300">
                Live 1,024-Leaf Commit TX
              </div>
              <div className="text-lg font-mono font-semibold text-white">3.23 B / recipient</div>
              <div className="text-[11px] font-mono text-sky-300 mt-0.5">
                Ledger #{commitTx.ledger.toLocaleString("en-US")} · Explorer →
              </div>
            </a>
          )}
        </div>

        {/* Compression Comparison */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
          <div className="rounded-xl border border-zinc-800 bg-[#060709] p-4">
            <div className="text-[10px] uppercase tracking-widest text-zinc-500">Naive PQ Vaults (1,024 payouts)</div>
            <div className="mt-1 text-xl font-semibold text-rose-400">3,388,416 B</div>
            <div className="text-zinc-400 mt-1">1,024 ML-DSA-65 verifications</div>
          </div>
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/20 p-4">
            <div className="text-[10px] uppercase tracking-widest text-emerald-300">QuantumMux v3.0 Merkle Root</div>
            <div className="mt-1 text-xl font-semibold text-emerald-400">3,309 B total</div>
            <div className="text-zinc-300 mt-1">1 ML-DSA-65 sig · 3.23 B/recipient (1,024×)</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#060709] p-4">
            <div className="text-[10px] uppercase tracking-widest text-zinc-500">Live Batch #1 On-Chain State</div>
            <div className="mt-1 text-xl font-semibold text-white">
              {(state?.claimedCount ?? DEPLOYMENT.merklePayroll1024.claimedCount).toLocaleString("en-US")} /{" "}
              {DEPLOYMENT.merklePayroll1024.leafCount.toLocaleString("en-US")} claimed
            </div>
            <div className="text-zinc-400 mt-1">
              Escrow remaining:{" "}
              {formatXlm(state?.remainingAmountStroops ?? DEPLOYMENT.merklePayroll1024.remainingAmountStroops)} XLM
            </div>
          </div>
        </div>

        {/* Interactive Leaf Picker & Live Claim */}
        <div className="mt-6 rounded-xl border border-zinc-800 bg-[#060709] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-sky-400">
                Interactive Live Claimer (Batch #1 · 0 ML-DSA Signatures On Claim)
              </div>
              <div className="text-xs text-zinc-400 mt-1">
                Pick Leaf <code className="text-zinc-200">#0</code> to test live <code className="text-rose-300">Error(Contract, #38)</code>{" "}
                double-claim bitmap defense, or pick any unclaimed leaf (<code className="text-emerald-300">#3–#1023</code>) to claim live on Stellar Protocol 30!
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {[0, 3, 42, 512, 1023].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setLeafIndex(preset);
                    inspectLeaf(preset);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs font-mono transition ${
                    leafIndex === preset
                      ? "border-sky-400 bg-sky-500/20 text-white"
                      : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                  }`}
                >
                  #{preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <input
              type="number"
              min={0}
              max={1023}
              value={leafIndex}
              onChange={(e) => {
                const v = Math.max(0, Math.min(1023, Number(e.target.value) || 0));
                setLeafIndex(v);
              }}
              aria-label="Merkle leaf index 0 to 1023"
              className="w-32 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm text-white"
            />
            <button
              type="button"
              onClick={() => inspectLeaf(leafIndex)}
              disabled={loading}
              className="rounded-lg border border-zinc-700 px-4 py-2.5 text-xs font-mono text-zinc-200 hover:bg-zinc-800 transition"
            >
              {loading ? "Computing Proof..." : "Load 10-Hash Proof"}
            </button>
            <button
              type="button"
              onClick={submitClaim}
              disabled={claiming}
              className="flex-1 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50 transition"
            >
              {claiming
                ? "Broadcasting Hash-Only Claim TX..."
                : state?.isClaimed
                ? `Test Double-Claim Defense on Leaf #${leafIndex} (Live RPC)`
                : `Claim Leaf #${leafIndex} Live On-Chain (0.01 XLM · 0 ML-DSA Sigs)`}
            </button>
          </div>

          {state && !state.error && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
              <div className="rounded-lg border border-zinc-800/80 bg-zinc-950 p-3 space-y-1">
                <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                  Leaf #{state.leafIndex} Zero-Reserve CAP-84 W... Recipient
                </div>
                <div className="text-sky-300 break-all">{state.recipient}</div>
                <div className="pt-1 text-zinc-400">
                  Amount: <span className="text-white">{formatXlm(state.leafAmountStroops)} XLM</span> · Bitmap Status:{" "}
                  <span className={state.isClaimed ? "text-amber-400" : "text-emerald-400"}>
                    {state.isClaimed ? "CLAIMED (u128 bit = 1)" : "UNCLAIMED (u128 bit = 0)"}
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-zinc-800/80 bg-zinc-950 p-3 space-y-1">
                <div className="text-[10px] uppercase tracking-widest text-zinc-500">
                  Grover-Safe SHA-256 Inclusion Proof ({state.proofDepth} siblings · {state.proofBytes} bytes)
                </div>
                <div className="text-zinc-400 break-all">
                  Root: <span className="text-emerald-300">{state.merkleRootHex.slice(0, 32)}...</span>
                </div>
                <div className="text-zinc-500 truncate">
                  Sibling[0]: {state.proofHex[0]?.slice(0, 36)}...
                </div>
              </div>
            </div>
          )}

          {claimResult && (
            <div
              className={`mt-4 rounded-xl border p-4 font-mono text-xs ${
                claimResult.claimed
                  ? "border-emerald-500/40 bg-emerald-950/25 text-emerald-200"
                  : "border-amber-500/40 bg-amber-950/25 text-amber-200"
              }`}
            >
              {claimResult.claimed ? (
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-emerald-300">
                    LEAF #{claimResult.leafIndex} CLAIMED LIVE ON PROTOCOL 30 — 0 ML-DSA SIGNATURES USED!
                  </div>
                  <div>
                    Proof size: <span className="text-white">{claimResult.proofBytes} bytes</span> (pure SHA-256) ·
                    Ledger: <span className="text-white">#{claimResult.ledger?.toLocaleString("en-US")}</span>
                  </div>
                  {claimResult.explorerUrl && (
                    <a
                      href={claimResult.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block mt-1 text-sky-400 underline"
                    >
                      Verify Live Hash-Only Claim TX on Stellar Expert ({claimResult.txHash?.slice(0, 14)}...) →
                    </a>
                  )}
                </div>
              ) : claimResult.rejectedOnChain ? (
                <div>
                  <div className="font-semibold text-amber-300">
                    DOUBLE-CLAIM REFUSED ON-CHAIN BY u128 BITMAP!
                  </div>
                  <div className="mt-1 text-zinc-300 break-all">{claimResult.rpcError}</div>
                </div>
              ) : (
                <div>Error: {claimResult.error}</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
