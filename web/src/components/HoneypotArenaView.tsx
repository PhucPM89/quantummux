"use client";

import { useEffect, useState } from "react";
import { DEPLOYMENT, formatXlm } from "@/lib/deployment";

interface HoneypotLiveState {
  subId: string;
  balanceStroops: string;
  honeypot: {
    decoyPkHex: string;
    tripped: boolean;
    tripCount: number;
    lastTrippedLedger: number;
    lastAttackerTag: string;
  } | null;
  hotSession: {
    revoked: boolean;
    epoch: string;
    maxPerTxStroops: string;
    maxTotalStroops: string;
    spentStroops: string;
  } | null;
  qdayStatus: {
    canaryPkHex: string;
    qdayActive: boolean;
    triggeredLedger: number;
    bountyBalanceStroops: string;
  };
}

interface HeistResult {
  trapped?: boolean;
  rejected?: boolean;
  reason?: string;
  txHash?: string;
  ledger?: number;
  explorerUrl?: string;
  attackerTag?: string;
  tripCount?: number;
  hotSessionRevoked?: boolean;
  vaultBalanceUntouchedStroops?: string;
  error?: string;
}

export default function HoneypotArenaView() {
  const [live, setLive] = useState<HoneypotLiveState | null>(null);
  const [secretInput, setSecretInput] = useState<string>(DEPLOYMENT.liveHoneypot.publicDecoySecretKey);
  const [attackerTag, setAttackerTag] = useState<string>("judge-live-heist");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<HeistResult | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  async function refresh() {
    try {
      const r = await fetch("/api/testnet/honeypot", { cache: "no-store" });
      if (r.ok) setLive(await r.json());
    } catch {}
  }

  useEffect(() => {
    refresh();
  }, []);

  async function fireHeist() {
    setRunning(true);
    setResult(null);
    try {
      const r = await fetch("/api/testnet/honeypot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secretKey: secretInput, attackerTag }),
      });
      const d = (await r.json()) as HeistResult;
      setResult(d);
      await refresh();
    } catch (e) {
      setResult({ error: e instanceof Error ? e.message : "Network error" });
    } finally {
      setRunning(false);
    }
  }

  const vaultBal = live?.balanceStroops ?? DEPLOYMENT.liveHoneypot.balanceStroops;
  const bountyBal = live?.qdayStatus?.bountyBalanceStroops ?? DEPLOYMENT.numsCanary.bountyStroops;
  const tripCount = live?.honeypot?.tripCount ?? DEPLOYMENT.liveHoneypot.tripCount;

  return (
    <div className="space-y-8">
      {/* LIVE PUBLISHED-KEY HONEYPOT ARENA */}
      <div className="rounded-2xl border border-zinc-800 bg-[#0b0d12] p-6 sm:p-8 text-zinc-100">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.18em] text-rose-400">
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
              Live Published-Key Honeypot · Vault #9999
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Here is our live private key. Try to steal the vault.
            </h2>
            <p className="mt-2 text-sm text-zinc-400 max-w-2xl">
              On a classic Stellar account, leaking this Ed25519 secret key drains 100% of funds in 5 seconds.
              On <span className="text-zinc-200 font-medium">QuantumMux v3.0</span>, using this planted decoy key
              triggers an on-chain cryptographic trap that kills all active Ed25519 hot sessions and keeps 100% of
              the <span className="text-emerald-400 font-mono">{formatXlm(vaultBal)} XLM</span> untouched behind NIST ML-DSA-65.
            </p>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-[#060709] px-4 py-3 text-right">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Protected Balance</div>
            <div className="text-2xl font-mono font-semibold text-emerald-400">{formatXlm(vaultBal)} XLM</div>
            <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
              Traps Fired: <span className="text-white">{tripCount.toLocaleString("en-US")}</span>
            </div>
          </div>
        </div>

        {/* Published Secret Key Box */}
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-4 mb-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-[11px] font-mono uppercase tracking-wider text-rose-300">
              Intentionally Published Stellar Ed25519 Decoy Secret Seed (Testnet Vault #9999)
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(DEPLOYMENT.liveHoneypot.publicDecoySecretKey);
                setCopiedKey(true);
                setTimeout(() => setCopiedKey(false), 1800);
              }}
              className="rounded-md border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-mono text-rose-200 hover:bg-rose-500/20 transition"
            >
              {copiedKey ? "Copied Secret Key" : "Copy Secret Key"}
            </button>
          </div>
          <input
            type="text"
            value={secretInput}
            onChange={(e) => setSecretInput(e.target.value)}
            aria-label="Stellar Ed25519 secret key"
            className="w-full rounded-lg border border-zinc-800 bg-[#060709] px-3 py-2.5 font-mono text-xs sm:text-sm text-rose-200 focus:border-sky-400 focus:outline-none"
          />
          <div className="mt-3 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={attackerTag}
              onChange={(e) => setAttackerTag(e.target.value)}
              placeholder="Attacker tag (recorded on-chain)"
              aria-label="Attacker tag"
              className="flex-1 rounded-lg border border-zinc-800 bg-[#060709] px-3 py-2.5 font-mono text-xs text-zinc-200 focus:border-sky-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={fireHeist}
              disabled={running}
              className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50 transition whitespace-nowrap"
            >
              {running ? "Broadcasting Live Heist TX..." : "Try to Steal With Secret Key (Live TX)"}
            </button>
          </div>
        </div>

        {/* Live Heist Execution Proof */}
        {result && (
          <div
            className={`rounded-xl border p-4 mb-5 font-mono text-xs ${
              result.trapped
                ? "border-emerald-500/40 bg-emerald-950/25 text-emerald-200"
                : "border-amber-500/40 bg-amber-950/25 text-amber-200"
            }`}
          >
            {result.trapped ? (
              <div className="space-y-1.5">
                <div className="text-sm font-semibold text-emerald-300">
                  BREACH TRAPPED ON-CHAIN — 0 STROOPS STOLEN
                </div>
                <div>
                  Attacker Tag: <span className="text-white">{result.attackerTag}</span> · Total Traps:{" "}
                  <span className="text-white">{result.tripCount}</span> · Ledger:{" "}
                  <span className="text-white">#{result.ledger?.toLocaleString("en-US")}</span>
                </div>
                <div>
                  Hot Ed25519 Session Revoked:{" "}
                  <span className="text-emerald-300">{String(result.hotSessionRevoked)}</span> · Vault #9999 Balance
                  Untouched:{" "}
                  <span className="text-white">
                    {formatXlm(result.vaultBalanceUntouchedStroops ?? vaultBal)} XLM
                  </span>
                </div>
                {result.explorerUrl && (
                  <a
                    href={result.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block mt-1 text-sky-400 underline hover:text-sky-300"
                  >
                    Verify Live Trap TX on Stellar Expert ({result.txHash?.slice(0, 14)}...) →
                  </a>
                )}
              </div>
            ) : result.rejected ? (
              <div>
                <div className="font-semibold text-amber-300">INVALID KEY REJECTED ON-CHAIN</div>
                <div className="mt-1 text-zinc-300 break-all">{result.reason}</div>
              </div>
            ) : (
              <div>Error: {result.error}</div>
            )}
          </div>
        )}

        {/* Side-by-side comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-zinc-800/90 bg-[#060709] p-4">
            <div className="font-mono uppercase tracking-wider text-rose-400 mb-1">Classic Stellar G... Account</div>
            <div className="text-zinc-300">
              Leaked Ed25519 secret key → <span className="text-rose-400 font-semibold">100% drained in 5 seconds</span>.
              Zero blast-radius cap. Zero automatic kill switch.
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800/90 bg-[#060709] p-4">
            <div className="font-mono uppercase tracking-wider text-emerald-400 mb-1">QuantumMux v3.0 Vault #9999</div>
            <div className="text-zinc-300">
              Decoy key triggers <code className="text-sky-300">trigger_honeypot_trap</code> →{" "}
              <span className="text-emerald-400 font-semibold">auto-revokes hot session on-chain</span>; 100% of funds
              stay locked behind Master NIST ML-DSA-65.
            </div>
          </div>
        </div>
      </div>

      {/* ZERO-ORACLE NUMS PROOF-OF-SHOR GLOBAL CIRCUIT BREAKER */}
      <div className="rounded-2xl border border-zinc-800 bg-[#0b0d12] p-6 sm:p-8 text-zinc-100">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-sky-400">
              Zero-Oracle Proof-of-Shor Global Circuit Breaker
            </div>
            <h3 className="mt-2 text-xl sm:text-2xl font-semibold text-white">
              Nothing-Up-My-Sleeve Curve25519 Canary + Live White-Hat Bounty
            </h3>
            <p className="mt-2 text-sm text-zinc-400">
              No human on Earth knows the private key of this prime-order Curve25519 point — it is deterministically
              computed as{" "}
              <code className="text-zinc-200 break-all">
                8 × hash_to_curve(SHA256(&quot;QuantumMux:NUMS:ProofOfShorCanary:StellarProtocol30:v1&quot; || 3))
              </code>
              . The first entity in history to break Ed25519 can submit a valid signature to{" "}
              <code className="text-sky-300">prove_ed25519_broken()</code> — instantly collecting the on-chain bounty
              while atomically disabling ALL Ed25519 hot sessions across all 2^64 sub-accounts in 1 ledger.
            </p>
          </div>
          <div className="rounded-xl border border-sky-500/30 bg-sky-950/20 px-4 py-3 text-right">
            <div className="text-[10px] font-mono uppercase tracking-widest text-sky-300">Live Shor Bounty</div>
            <div className="text-2xl font-mono font-semibold text-white">{formatXlm(bountyBal)} XLM</div>
            <div className="text-[11px] font-mono text-emerald-400 mt-0.5">
              {live?.qdayStatus?.qdayActive ? "Q-DAY ACTIVE (ML-DSA ONLY)" : "ARMED · ED25519 INTACT"}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-4 font-mono text-xs">
          <div className="min-w-0 rounded-xl border border-zinc-800 bg-[#060709] p-4 space-y-2">
            <div className="text-[10px] uppercase tracking-widest text-zinc-500">Immutable NUMS Canary StrKey</div>
            <div className="text-sky-300 break-all">{DEPLOYMENT.numsCanary.stellarAddress}</div>
            <div className="text-[10px] uppercase tracking-widest text-zinc-500 pt-1">Raw 32-Byte Curve25519 Point</div>
            <div className="text-zinc-300 break-all">{DEPLOYMENT.numsCanary.pkHex}</div>
          </div>
          <div className="min-w-0 rounded-xl border border-zinc-800 bg-[#060709] p-4 flex flex-col justify-between">
            <div>
              <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-2">
                Independently Verify Zero Backdoor (1 Command)
              </div>
              <pre className="rounded-lg bg-zinc-950 border border-zinc-800 p-3 text-emerald-300 overflow-x-auto">
                cd scripts &amp;&amp; node verify-nums-canary.mjs
              </pre>
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText("cd scripts && node verify-nums-canary.mjs");
                setCopiedCmd(true);
                setTimeout(() => setCopiedCmd(false), 1800);
              }}
              className="mt-3 self-start rounded-md border border-zinc-700 px-3 py-1.5 text-[11px] text-zinc-200 hover:bg-zinc-800 transition"
            >
              {copiedCmd ? "Copied Verifier Command" : "Copy Verifier Command"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
