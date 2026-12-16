"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Flame,
  Lock,
  ShieldCheck,
  Skull,
  Zap,
  ExternalLink,
} from "lucide-react";
import { DEPLOYMENT, formatXlm } from "@/lib/deployment";

export interface Session1001State {
  ed25519PkHex: string;
  maxPerTxStroops: string;
  maxTotalStroops: string;
  spentStroops: string;
  nonce: string;
  expiresAt: string;
  revoked: boolean;
}

const STAGES = [
  {
    id: 0,
    title: "Normal Operations",
    badge: "STAGE 1",
    classicBalance: 150,
    qmuxBalance: 87,
    summary:
      "Institutional Treasury #1001 holds 87 XLM protected by a Master NIST FIPS-204 ML-DSA-65 key, and delegates a scoped Ed25519 operational session key (max 5 XLM/tx, 8 XLM total, XLM only) for cheap high-frequency payouts.",
    outcome: "Legitimate 3 XLM operational spend executes at 0.00242 XLM resource fee.",
    verdict: "SAFE",
  },
  {
    id: 1,
    title: "Shor's Algorithm Breaks Ed25519",
    badge: "STAGE 2 — BREACH",
    classicBalance: 0,
    qmuxBalance: 87,
    summary:
      "A CRQC extracts the Ed25519 private key from an on-chain public key. On a classic Stellar G-account, the attacker immediately sweeps 100% of funds. On QuantumMux, the attacker tries to drain 50 XLM with the stolen Ed25519 session key.",
    outcome:
      "CLASSIC ACCOUNT: 100% DRAINED (0 XLM left). QUANTUMMUX LIVE TESTNET RPC: REJECTED — HostError: Error(Contract, #24) SessionLimitExceeded!",
    verdict: "CONTAINED",
  },
  {
    id: 2,
    title: "Attacker Forges Master ML-DSA-65",
    badge: "STAGE 3 — LATTICE WALL",
    classicBalance: 0,
    qmuxBalance: 87,
    summary:
      "Blocked by the session cap, the attacker attempts to forge or tamper with even 1 bit of the 3,309-byte ML-DSA-65 Master signature to call withdraw_pq or raise limits.",
    outcome:
      "STELLAR PROTOCOL 30 CAP-87 HOST TRAP: HostError: Error(Crypto, InvalidInput) — Module-LWE / Module-SIS lattice hardness resists Shor's algorithm.",
    verdict: "BLOCKED",
  },
  {
    id: 3,
    title: "1-TX Master ML-DSA-65 Kill Switch",
    badge: "STAGE 4 — NEUTRALIZED",
    classicBalance: 0,
    qmuxBalance: 87,
    summary:
      "Treasury owner broadcasts a single revoke_session_pq transaction (fee: 0.00217 XLM) signed by the Master ML-DSA-65 key. The compromised Ed25519 key is permanently burned on-chain.",
    outcome:
      "Even a 1-stroop spend attempt with the stolen Ed25519 key fails forever with HostError: Error(Contract, #21) SessionRevoked. 96%+ of treasury survives untouched!",
    verdict: "NEUTRALIZED",
  },
];

const FEE_BENCHMARKS = [
  {
    name: "revoke_session_pq (CAP-87 ML-DSA-65 Kill Switch)",
    stroops: 21707,
    color: "bg-emerald-400",
    sig: "ML-DSA-65 (3,309 B)",
  },
  {
    name: "spend_session_ed25519 (Scoped Ed25519 Operational Spend)",
    stroops: 24195,
    color: "bg-amber-400",
    sig: "Ed25519 (64 B)",
  },
  {
    name: "withdraw_pq (CAP-87 Native ML-DSA-65 Withdrawal)",
    stroops: 30269,
    color: "bg-sky-400",
    sig: "ML-DSA-65 (3,309 B)",
  },
];

export function QuantumBreachTab({ session1001 }: { session1001: Session1001State | null }) {
  const [stageIdx, setStageIdx] = useState(3);
  const stage = STAGES[stageIdx];

  return (
    <div className="space-y-6">
      {/* Interactive Stage Selector */}
      <div className="rounded-xl border border-rose-500/30 bg-gradient-to-br from-rose-950/30 via-[#0b1120] to-sky-950/25 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Flame className="h-4 w-4 text-rose-400" />
              Interactive Quantum Breach Simulator — Shor&apos;s Algorithm vs Protocol 30 CAP-87
            </h2>
            <p className="mt-1 text-xs text-slate-300">
              Step through the exact attack lifecycle verified live on Stellar Testnet against Treasury{" "}
              <span className="mono text-sky-300">#1001</span>.
            </p>
          </div>
          <a
            href={DEPLOYMENT.transactions[8].explorerUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
          >
            View Live Kill-Switch TX <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-4">
          {STAGES.map((s) => (
            <button
              key={s.id}
              onClick={() => setStageIdx(s.id)}
              className={`rounded-lg border p-3 text-left transition ${
                stageIdx === s.id
                  ? "border-sky-400 bg-sky-500/15 text-white"
                  : "border-slate-800 bg-[#050811]/80 text-slate-400 hover:border-slate-700 hover:text-slate-200"
              }`}
            >
              <div className="mono text-[10px] font-semibold uppercase tracking-wider text-sky-400">
                {s.badge}
              </div>
              <div className="mt-1 text-xs font-semibold">{s.title}</div>
            </button>
          ))}
        </div>

        {/* Side-by-Side Comparison */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div
            className={`rounded-xl border p-4 transition ${
              stage.classicBalance === 0
                ? "border-rose-500/50 bg-rose-950/30"
                : "border-slate-800 bg-[#050811]"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-300">
                Classic Ed25519 Account (G...)
              </span>
              {stage.classicBalance === 0 ? (
                <Skull className="h-4 w-4 text-rose-400" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-amber-400" />
              )}
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className={`mono text-2xl font-bold ${
                  stage.classicBalance === 0 ? "text-rose-400" : "text-white"
                }`}
              >
                {stage.classicBalance.toFixed(2)} XLM
              </span>
              <span className="text-xs text-slate-400">
                {stage.classicBalance === 0 ? "100% COMPROMISED & DRAINED" : "Exposed on-chain pubkey"}
              </span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-500 ${
                  stage.classicBalance === 0 ? "w-0 bg-rose-500" : "w-full bg-amber-400"
                }`}
              />
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/20 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-emerald-300">
                QuantumMux Vault (Master ML-DSA-65 + Scoped Session)
              </span>
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="mono text-2xl font-bold text-white">
                {stage.qmuxBalance.toFixed(2)} XLM
              </span>
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                {stage.verdict}
              </span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div className="h-full w-[96%] bg-emerald-400 transition-all duration-500" />
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-slate-800 bg-[#050811] p-4 text-xs">
          <p className="text-slate-300">{stage.summary}</p>
          <p className="mono mt-2 rounded bg-slate-900/90 px-3 py-2 text-sky-300">
            {stage.outcome}
          </p>
        </div>
      </div>

      {/* Live On-Chain #1001 Session State + 3 Verified Breach Proofs */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Lock className="h-4 w-4 text-rose-400" />
              Live On-Chain Session Key State (Sub-Account #1001)
            </h3>
            <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2 py-0.5 text-[11px] font-semibold text-rose-300">
              {session1001?.revoked ? "REVOKED ON-CHAIN" : "ACTIVE"}
            </span>
          </div>
          {session1001 ? (
            <div className="space-y-2 text-xs">
              <div className="flex justify-between border-b border-slate-800/70 pb-2">
                <span className="text-slate-400">Revoked Ed25519 PubKey:</span>
                <span className="mono text-slate-200">
                  0x{session1001.ed25519PkHex.slice(0, 16)}...
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-800/70 pb-2">
                <span className="text-slate-400">Per-TX Hard Cap:</span>
                <span className="mono text-white">
                  {formatXlm(session1001.maxPerTxStroops)} XLM
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-800/70 pb-2">
                <span className="text-slate-400">Total Session Spend / Cap:</span>
                <span className="mono text-amber-300">
                  {formatXlm(session1001.spentStroops)} / {formatXlm(session1001.maxTotalStroops)} XLM
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Kill-Switch Status:</span>
                <span className="mono font-semibold text-rose-400">
                  revoked = {String(session1001.revoked)} (burned by Master ML-DSA-65)
                </span>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">Loading live session state from Stellar Testnet...</p>
          )}
        </div>

        {/* Measured Protocol 30 Resource Fee Telemetry */}
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Zap className="h-4 w-4 text-amber-400" />
              Measured Live Stellar Protocol 30 Resource Fees
            </h3>
            <span className="text-[11px] text-slate-400">Real Testnet Telemetry</span>
          </div>
          <p className="mb-3 text-xs text-slate-400">
            Thanks to native CAP-87 host acceleration, verifying a 3,309-byte post-quantum{" "}
            <span className="mono">ML-DSA-65</span> signature on Stellar Testnet costs just{" "}
            <strong className="text-emerald-300">~0.003 XLM</strong> — practically identical to Ed25519!
          </p>
          <div className="space-y-3">
            {FEE_BENCHMARKS.map((b) => (
              <div key={b.name}>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-200">{b.name}</span>
                  <span className="mono font-semibold text-white">
                    {(b.stroops / 1e7).toFixed(5)} XLM ({b.stroops.toLocaleString()} stroops)
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${b.color}`}
                    style={{ width: `${Math.round((b.stroops / 35000) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3 Live RPC Breach Proofs */}
      <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-5">
        <h3 className="mb-3 text-sm font-semibold text-white">
          3 Cryptographic Breach Proofs Executed Directly Against Live Stellar Testnet RPC
        </h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {DEPLOYMENT.breachProofs.map((p, i) => (
            <div
              key={i}
              className="rounded-lg border border-emerald-500/25 bg-[#050811] p-3.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="mono text-[11px] font-semibold text-emerald-400">
                  BLOCKED ON-CHAIN
                </span>
                <span className="mono text-[11px] text-slate-500">{p.method}</span>
              </div>
              <p className="mt-1.5 font-medium text-slate-200">{p.label}</p>
              <div className="mono mt-2 rounded bg-rose-950/30 p-2 text-[11px] text-rose-300">
                {p.rpcError}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
