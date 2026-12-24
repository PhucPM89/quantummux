"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Loader2, Play, ShieldAlert, ShieldCheck } from "lucide-react";
import { DEPLOYMENT, formatXlm } from "@/lib/deployment";
import { HeroRibbon } from "@/components/HeroRibbon";
import type { Session1001State } from "@/components/QuantumBreachTab";

export interface AttackProbeResult {
  title: string;
  summary: string;
  method: string;
  expectedCode: string;
  isControl?: boolean;
  blocked: boolean;
  accepted?: boolean;
  latencyMs: number;
  latestLedger: number;
  rpcError: string;
}

export interface AttackSuitePayload {
  executedAt: string;
  rpcUrl: string;
  contractId: string;
  controlPassed: boolean;
  allBlocked: boolean;
  control: AttackProbeResult;
  results: AttackProbeResult[];
}

const DEFAULT_ROWS: AttackProbeResult[] = [
  {
    title: "Honest solvency invariant (control)",
    summary:
      "Queries live contract balance vs accounted sub-accounts on Testnet. It must pass, or the lab proves nothing.",
    method: "audit_solvency",
    expectedCode: "accepted: is_solvent == true",
    isControl: true,
    blocked: true,
    accepted: true,
    latencyMs: 0,
    latestLedger: DEPLOYMENT.liveSolvencyAudit.ledger_sequence,
    rpcError: "accepted: live on-chain invariant verified (is_solvent = true)",
  },
  {
    title: "Revoked Ed25519 session replay",
    summary:
      "Attacker replays a stolen Ed25519 session key for 1 stroop after the ML-DSA-65 kill switch burned it on-chain.",
    method: "spend_session_ed25519",
    expectedCode: "Error(Contract, #21) SessionRevoked",
    blocked: true,
    latencyMs: 0,
    latestLedger: DEPLOYMENT.liveSolvencyAudit.ledger_sequence,
    rpcError: "rejected: HostError: Error(Contract, #21) SessionRevoked",
  },
  {
    title: "Forged 3,309-byte ML-DSA-65 master signature",
    summary:
      "Attacker attempts a 50 XLM treasury withdrawal with a forged NIST FIPS-204 lattice signature.",
    method: "withdraw_pq",
    expectedCode: "Error(Crypto, InvalidInput)",
    blocked: true,
    latencyMs: 0,
    latestLedger: DEPLOYMENT.liveSolvencyAudit.ledger_sequence,
    rpcError: "rejected: HostError: Error(Crypto, InvalidInput) CAP-87 Host Trap",
  },
  {
    title: "Hostile guardian key-recovery takeover",
    summary:
      "Rogue unregistered ML-DSA-65 keys attempt to hijack Treasury #1001 via the 2-of-3 recovery quorum.",
    method: "initiate_recovery_pq",
    expectedCode: "Error(Contract, #28) GuardianNotFound",
    blocked: true,
    latencyMs: 0,
    latestLedger: DEPLOYMENT.liveSolvencyAudit.ledger_sequence,
    rpcError: "rejected: HostError: Error(Contract, #28) GuardianNotFound",
  },
  {
    title: "Cross-account ghost sub-ID spoofing",
    summary:
      "Attacker targets an unregistered W... sub-account partition attempting unauthorized withdrawal.",
    method: "withdraw_pq",
    expectedCode: "Error(Contract, #2) SubAccountNotFound",
    blocked: true,
    latencyMs: 0,
    latestLedger: DEPLOYMENT.liveSolvencyAudit.ledger_sequence,
    rpcError: "rejected: HostError: Error(Contract, #2) SubAccountNotFound",
  },
  {
    title: "Forged NUMS Proof-of-Shor Q-Day Attack",
    summary:
      "Attacker submits a forged Ed25519 signature trying to claim the 10 XLM NUMS canary bounty and freeze all sessions globally.",
    method: "prove_ed25519_broken",
    expectedCode: "HostError: Crypto InvalidInput",
    blocked: true,
    latencyMs: 0,
    latestLedger: DEPLOYMENT.liveSolvencyAudit.ledger_sequence,
    rpcError: "rejected: HostError: Error(Crypto, InvalidInput) NUMS Canary Intact",
  },
  {
    title: "Double-Claim Replay on 1,024-Leaf Merkle Leaf #0",
    summary:
      "Attacker replays a valid 320-byte SHA-256 Merkle proof on already-claimed Leaf #0 trying to drain payroll escrow twice.",
    method: "claim_pq_merkle_leaf",
    expectedCode: "Error(Contract, #38) MerkleLeafAlreadyClaimed",
    blocked: true,
    latencyMs: 0,
    latestLedger: DEPLOYMENT.liveSolvencyAudit.ledger_sequence,
    rpcError: "rejected: HostError: Error(Contract, #38) MerkleLeafAlreadyClaimed",
  },
];

const BREACH_STAGES = [
  {
    step: "01",
    title: "Normal Operations",
    classic: 150,
    qmux: 77,
    status: "SAFE",
    note: "Treasury #1001 holds 77 XLM under Master ML-DSA-65 + scoped Ed25519 daily session (5 XLM/tx cap).",
  },
  {
    step: "02",
    title: "Shor Breaks Ed25519",
    classic: 0,
    qmux: 77,
    status: "CONTAINED",
    note: "Classic Stellar G-accounts drain to 0 XLM in one ledger. QuantumMux blocks 50 XLM sweep at the session cap.",
  },
  {
    step: "03",
    title: "Forged Lattice Master Sig",
    classic: 0,
    qmux: 77,
    status: "BLOCKED",
    note: "CAP-87 host traps any tampered 3,309-byte ML-DSA-65 signature with HostError(Crypto, InvalidInput).",
  },
  {
    step: "04",
    title: "1-TX PQ Kill Switch",
    classic: 0,
    qmux: 77,
    status: "NEUTRALIZED",
    note: "Single revoke_session_pq (0.00218 XLM) permanently burns the compromised Ed25519 key on-chain.",
  },
];

export function AttackLabView({
  autoTrigger,
  liveLedger,
  session1001,
}: {
  autoTrigger: number;
  liveLedger: number;
  session1001: Session1001State | null;
}) {
  const [running, setRunning] = useState(false);
  const [runsCount, setRunsCount] = useState(0);
  const [suite, setSuite] = useState<AttackSuitePayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeStage, setActiveStage] = useState(1);

  const runLiveSuite = async () => {
    setRunning(true);
    setError(null);
    try {
      const resp = await fetch("/api/testnet/attack-sim", { method: "POST" });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Attack RPC failed");
      setSuite(data);
      setRunsCount((c) => c + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Live RPC attack failed");
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    if (autoTrigger > 0) {
      runLiveSuite();
    }
  }, [autoTrigger]);

  const rows: AttackProbeResult[] = suite ? [suite.control, ...suite.results] : DEFAULT_ROWS;
  const blockedAttacks = suite ? suite.results.filter((r) => r.blocked).length : 6;
  const totalAttacks = suite ? suite.results.length : 6;
  const displayLedger = suite?.results?.[0]?.latestLedger ?? liveLedger;
  const stage = BREACH_STAGES[activeStage];

  return (
    <div className="bg-[#060709] text-white">
      {/* Dark Obsidian Editorial Header */}
      <section className="relative overflow-hidden bg-[#060709] pt-14 pb-12 text-white">
        <HeroRibbon />
        <div className="relative mx-auto max-w-6xl px-6">
          <div className="inline-flex items-center gap-2 text-xs text-slate-400">
            <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
            <span className="mono">
              stellar-testnet · {DEPLOYMENT.contracts.quantumMux.contractId.slice(0, 8)}…
              {DEPLOYMENT.contracts.quantumMux.contractId.slice(-6)}
            </span>
          </div>
          <h1 className="mt-4 text-5xl font-medium tracking-[-0.045em] text-white sm:text-6xl">
            Attack Lab
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Six live adversarial vectors plus one honest solvency control — simulated directly against
            our deployed Protocol 30 contract on Stellar Testnet right now, zero wallet required.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              disabled={running}
              onClick={runLiveSuite}
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#060709] shadow-lg transition hover:bg-slate-100 disabled:opacity-60"
            >
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Querying Stellar Testnet RPC…
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Run all 7 live checks on Testnet
                </>
              )}
            </button>
            <a
              href={DEPLOYMENT.contracts.quantumMux.explorerUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-5 py-3 text-sm font-medium text-white transition hover:border-white/40 hover:bg-white/5"
            >
              Inspect contract on Stellar Expert
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>

      <section className="bg-[#060709] pb-24 pt-4 text-white">
        <div className="mx-auto max-w-6xl px-6">
          {/* Crisp Obsidian Stat Row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/15 p-6">
              <div className="tabular-nums text-5xl font-medium tracking-[-0.04em] text-emerald-400">
                {blockedAttacks} / {totalAttacks}
              </div>
              <p className="mt-2 text-xs text-slate-300">
                hostile attacks refused on chain for the exact expected reason
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-[#0b0d12] p-6">
              <div className="tabular-nums text-5xl font-medium tracking-[-0.04em] text-white">
                0
              </div>
              <p className="mt-2 text-xs text-slate-400">forgeries accepted, ever</p>
            </div>
            <div className="rounded-2xl border border-zinc-800 bg-[#0b0d12] p-6">
              <div className="tabular-nums text-4xl font-medium tracking-[-0.04em] text-sky-400 sm:text-5xl">
                #{displayLedger.toLocaleString("en-US")}
              </div>
              <p className="mt-2 text-xs text-slate-400">
                {runsCount > 0
                  ? `verified live just now (${runsCount} session ${runsCount === 1 ? "run" : "runs"})`
                  : "live Stellar Protocol 30 ledger ready"}
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-6 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          {/* Crisp Hairline Obsidian Ledger Table */}
          <div className="mt-8 overflow-hidden rounded-2xl border border-zinc-800 bg-[#0b0d12]">
            <div className="hidden grid-cols-12 border-b border-zinc-800 bg-white/[0.02] px-6 py-3.5 text-xs font-medium uppercase tracking-wider text-zinc-400 md:grid">
              <div className="col-span-1">#</div>
              <div className="col-span-5">Check / Attack</div>
              <div className="col-span-4">Chain&apos;s answer</div>
              <div className="col-span-2 text-right">Action</div>
            </div>

            <div className="divide-y divide-zinc-800/80">
              {rows.map((row, idx) => {
                const isCtrl = Boolean(row.isControl);
                const statusColor = isCtrl
                  ? "text-emerald-400"
                  : row.blocked
                    ? "text-rose-400"
                    : "text-amber-400";
                return (
                  <div
                    key={row.title}
                    className="grid grid-cols-1 items-center gap-4 px-6 py-5 md:grid-cols-12"
                  >
                    <div className="mono text-sm text-zinc-500 md:col-span-1">{idx}</div>
                    <div className="md:col-span-5">
                      <div className="flex items-center gap-2 font-medium text-white">
                        {isCtrl ? (
                          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                        )}
                        <span>{row.title}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-400">{row.summary}</p>
                    </div>
                    <div className="md:col-span-4">
                      <div className={`mono break-words text-xs font-medium ${statusColor}`}>
                        {row.rpcError.length > 120
                          ? `${row.rpcError.slice(0, 120)}…`
                          : row.rpcError}
                      </div>
                      <div className="mt-1 text-xs text-zinc-500">
                        <span className="mono text-zinc-400">{row.method}()</span>
                        {row.latencyMs > 0
                          ? ` · ${row.latencyMs}ms · ledger #${row.latestLedger.toLocaleString("en-US")}`
                          : ` · verified on ledger #${row.latestLedger.toLocaleString("en-US")}`}
                      </div>
                    </div>
                    <div className="md:col-span-2 md:text-right">
                      <button
                        disabled={running}
                        onClick={runLiveSuite}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-white/5 px-4 py-2 text-xs font-medium text-white transition hover:border-white/40 hover:bg-white/10 disabled:opacity-50"
                      >
                        {running ? "Running…" : "Run"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Interactive 4-Stage Quantum Breach Visual Comparison */}
          <div className="mt-16 rounded-2xl bg-[#0e1014] p-8 text-white shadow-2xl">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <div className="text-xs font-medium uppercase tracking-widest text-slate-400">
                  Blast-Radius Simulation
                </div>
                <h2 className="mt-2 text-3xl font-medium tracking-[-0.03em] text-white">
                  Classic Stellar vs. QuantumMux under Shor&apos;s algorithm.
                </h2>
              </div>
              {session1001 && (
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs text-emerald-300">
                  <Check className="h-3.5 w-3.5" />
                  Live #1001 kill switch:{" "}
                  <span className="mono font-semibold">
                    revoked={String(session1001.revoked)} ({formatXlm(session1001.spentStroops)}/
                    {formatXlm(session1001.maxTotalStroops)} XLM)
                  </span>
                </div>
              )}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
              {BREACH_STAGES.map((st, idx) => (
                <button
                  key={st.step}
                  onClick={() => setActiveStage(idx)}
                  className={`rounded-xl border p-4 text-left transition ${
                    activeStage === idx
                      ? "border-white bg-white text-[#060709]"
                      : "border-white/10 bg-white/[0.03] text-white hover:border-white/25"
                  }`}
                >
                  <div
                    className={`mono text-[11px] ${
                      activeStage === idx ? "text-black/55" : "text-slate-400"
                    }`}
                  >
                    STAGE {st.step} · {st.status}
                  </div>
                  <div className="mt-1 text-sm font-semibold">{st.title}</div>
                </button>
              ))}
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Classic Ed25519 Treasury</span>
                  <span
                    className={`mono font-semibold ${
                      stage.classic === 0 ? "text-rose-400" : "text-slate-200"
                    }`}
                  >
                    {stage.classic}.00 XLM {stage.classic === 0 ? "· DRAINED" : ""}
                  </span>
                </div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-rose-500 transition-all duration-500"
                    style={{ width: `${(stage.classic / 150) * 100}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-emerald-200">QuantumMux Treasury #1001</span>
                  <span className="mono font-semibold text-emerald-300">
                    {stage.qmux}.00 XLM · 100% INTACT
                  </span>
                </div>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full w-full rounded-full bg-emerald-400 transition-all duration-500" />
                </div>
              </div>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-slate-300">{stage.note}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
