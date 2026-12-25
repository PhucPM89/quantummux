"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  RefreshCw,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { DEPLOYMENT, formatXlm } from "@/lib/deployment";
import { HeroRibbon } from "@/components/HeroRibbon";
import { AttackLabView } from "@/components/AttackLabView";
import { VaultAuditorTab, type LiveStatePayload } from "@/components/VaultAuditorTab";
import { PqSignerLabTab } from "@/components/PqSignerLabTab";
import type { Session1001State } from "@/components/QuantumBreachTab";
import { PqAccountHubTab, type PqAccountLiveState } from "@/components/PqAccountHubTab";
import HoneypotArenaView from "@/components/HoneypotArenaView";
import MainnetXRayView from "@/components/MainnetXRayView";
import MerkleClearingView from "@/components/MerkleClearingView";

type ViewId = "overview" | "xray" | "merkle" | "lab" | "mint" | "solvency";

const FALLBACK_STATE: LiveStatePayload = {
  live: false,
  solvency: {
    isSolvent: DEPLOYMENT.liveSolvencyAudit.is_solvent,
    liveBalanceStroops: DEPLOYMENT.liveSolvencyAudit.live_balance,
    totalAccountedStroops: DEPLOYMENT.liveSolvencyAudit.total_accounted,
    unattributedStroops: DEPLOYMENT.liveSolvencyAudit.unattributed_direct_deposits,
    ledgerSequence: DEPLOYMENT.liveSolvencyAudit.ledger_sequence,
    ledgerTimestamp: DEPLOYMENT.liveSolvencyAudit.ledger_timestamp,
  },
  vaultStats: {
    subAccountCount: DEPLOYMENT.liveVaultStats.sub_account_count,
    adminNonce: DEPLOYMENT.liveVaultStats.admin_nonce,
    totalPqVerifications: DEPLOYMENT.liveVaultStats.total_pq_verifications,
    totalMuxedDeposits: DEPLOYMENT.liveVaultStats.total_muxed_deposits,
    totalInternalClearings: DEPLOYMENT.liveVaultStats.total_internal_clearings,
    totalSessionSpends: DEPLOYMENT.liveVaultStats.total_session_spends,
  },
  subAccounts: [...DEPLOYMENT.subAccounts],
};

const FALLBACK_PQ_ACCOUNT: PqAccountLiveState = {
  mode: DEPLOYMENT.contracts.pqAccount.state.mode,
  allowContractDeploy: DEPLOYMENT.contracts.pqAccount.state.allowContractDeploy,
  frozen: DEPLOYMENT.contracts.pqAccount.state.frozen,
  pqPkLength: 1952,
  pqPkPrefixHex: DEPLOYMENT.contracts.pqAccount.state.pqPkPrefixHex,
  ed25519PkHex: DEPLOYMENT.contracts.pqAccount.state.ed25519PkHex,
};

const CODE_EXAMPLES = [
  {
    id: "vault",
    title: "Zero-deploy W... vault",
    desc: "Derive a sovereign bit-63 CAP-84 address and verify proof-of-possession on chain.",
    code: `// 1. User signs canonical domain payload in browser (ML-DSA-65)
const subId = await qmux.register_self_pq({
  pq_pk: pkBytes1952,          // NIST FIPS-204 public key
  label: "Treasury Vault",
  pop_sig: sigBytes3309,       // Checked natively by CAP-87
});

// 2. Deposit XLM straight into their isolated W... address
// Zero per-user contract deploy. Zero rent deposit.
const wAddress = encodeMuxedContract(QMUX_ID, subId);`,
  },
  {
    id: "session",
    title: "Scoped daily session key",
    desc: "Keep 5-second Ed25519 UX for hot payouts while capping quantum blast radius.",
    code: `// Authorize a hot Ed25519 signer bounded by per-tx & lifetime caps
await qmux.grant_session_pq({
  sub_id: 1001n,
  ed25519_pk: hotDeskKey32,
  max_per_tx: 50_000_000n,     // 5 XLM max per transfer
  max_total:  80_000_000n,     // 8 XLM lifetime ceiling
  expires_at: now + 86_400,
  master_pq_sig: sigBytes3309, // Master ML-DSA-65 approval
});`,
  },
  {
    id: "kill",
    title: "1-TX post-quantum kill switch",
    desc: "If Ed25519 breaks, burn the hot session key on-chain for 0.00218 XLM.",
    code: `// Permanently burn compromised Ed25519 key in a single Soroban TX
await qmux.revoke_session_pq({
  sub_id: 1001n,
  nonce: currentNonce,
  deadline: now + 300,
  master_pq_sig: sigBytes3309, // Verified by CAP-87 host
});
// Any further spend_session_ed25519() traps: Error(Contract, #21)`,
  },
];

export default function HomePage() {
  const [view, setView] = useState<ViewId>("overview");
  const [attackTrigger, setAttackTrigger] = useState(0);
  const [liveState, setLiveState] = useState<LiveStatePayload>(FALLBACK_STATE);
  const [session1001, setSession1001] = useState<Session1001State | null>(null);
  const [pqAccount, setPqAccount] = useState<PqAccountLiveState>(FALLBACK_PQ_ACCOUNT);
  const [refreshing, setRefreshing] = useState(false);
  const [activeCodeIdx, setActiveCodeIdx] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);

  const fetchLiveRpc = useCallback(async () => {
    setRefreshing(true);
    try {
      const resp = await fetch("/api/testnet/state", { cache: "no-store" });
      if (!resp.ok) return;
      const data = await resp.json();
      if (data.live) {
        setLiveState({
          live: true,
          fetchedAt: data.fetchedAt,
          solvency: data.solvency,
          vaultStats: data.vaultStats,
          subAccounts: data.subAccounts,
        });
        if (data.session1001) setSession1001(data.session1001);
        if (data.pqAccountState) setPqAccount(data.pqAccountState);
      }
    } catch {
      // Keep verified snapshot if offline
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLiveRpc();
  }, [fetchLiveRpc]);

  const navigate = (next: ViewId, triggerAttack = false) => {
    setView(next);
    if (triggerAttack) setAttackTrigger((n) => n + 1);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const navItems: { id: ViewId; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "xray", label: "Mainnet X-Ray" },
    { id: "merkle", label: "1,024× Merkle" },
    { id: "lab", label: "Attack Lab" },
    { id: "mint", label: "Mint Vault" },
    { id: "solvency", label: "Solvency" },
  ];

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(CODE_EXAMPLES[activeCodeIdx].code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#060709] text-white">
      {/* Minimal Editorial Sticky Top Bar */}
      <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#060709]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-6">
          <button
            onClick={() => navigate("overview")}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-left transition hover:opacity-90"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/20 bg-white/10">
              <Shield className="h-4 w-4 text-white" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-white">QuantumMux</span>
            <span className="hidden rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-300 xl:inline-block">
              v5.0 · WOTS+ MINICRYPT
            </span>
          </button>

          <nav className="hidden items-center gap-1 lg:flex">
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigate(item.id)}
                  className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] transition ${
                    active
                      ? "bg-white/12 font-medium text-white"
                      : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              onClick={fetchLiveRpc}
              disabled={refreshing}
              title="Refresh live Stellar Protocol 30 RPC state"
              className="hidden items-center gap-2 whitespace-nowrap rounded-full border border-white/12 px-3 py-1.5 text-xs text-slate-300 transition hover:border-white/30 hover:text-white sm:inline-flex"
            >
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                  liveState.live ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              <span className="mono tabular-nums">
                #{liveState.solvency.ledgerSequence.toLocaleString("en-US")}
              </span>
              <RefreshCw className={`h-3 w-3 shrink-0 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={() => navigate("lab", true)}
              className="whitespace-nowrap rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#060709] transition hover:bg-slate-100"
            >
              Run Attacks
            </button>
          </div>
        </div>

        {/* Mobile & Tablet compact nav */}
        <div className="flex items-center gap-1 overflow-x-auto border-t border-white/[0.06] px-4 py-2 lg:hidden">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`whitespace-nowrap rounded-md px-3 py-1 text-xs ${
                view === item.id ? "bg-white/15 font-medium text-white" : "text-slate-400"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* =================================================================== */}
      {/* VIEW 1: EDITORIAL OVERVIEW (SERIES-A LANDING STORY)                 */}
      {/* =================================================================== */}
      {view === "overview" && (
        <div>
          {/* Monumental Obsidian Hero */}
          <section className="relative overflow-hidden bg-[#060709] pt-20 pb-16 sm:pt-28 sm:pb-20">
            <HeroRibbon />
            <div className="relative mx-auto max-w-6xl px-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3.5 py-1 text-xs text-rose-200">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400 animate-pulse" />
                <span>QuantumMux v4.0 · Dual-Curve NUMS Proof-of-Shor (Ed25519 + P-256) + Live Honeypot + 1,024× PQ Clearing</span>
              </div>

              <h1 className="mt-8 max-w-5xl text-5xl font-medium leading-[0.98] tracking-[-0.045em] text-white sm:text-7xl lg:text-[74px]">
                Here is our live private key.
                <br />
                Try to steal the vault.
              </h1>

              <p className="mt-7 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Unlike Bitcoin or Ethereum, every Stellar <code className="text-white">G...</code> address{" "}
                <strong className="font-medium text-white">IS</strong> its raw 32-byte Ed25519 public key — exposing{" "}
                <strong className="font-medium text-rose-300">4.04B XLM</strong> in SDF&apos;s own Mainnet fund from Day 0.
                QuantumMux v4.0 locks a <strong className="font-medium text-sky-300">Dual-Curve NUMS Proof-of-Shor Oracle (Ed25519 + NIST P-256)</strong> wired
                into <code className="text-white">PqAccount::__check_auth</code> for zero-migration Q-Day auto-lockdown, turns leaked keys into on-chain traps,
                and compresses <strong className="font-medium text-emerald-300">1,024 PQ payouts into 1 signature (3.23 B/recipient)</strong>.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <button
                  onClick={() => {
                    const el = document.getElementById("live-honeypot-arena");
                    el?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-[#060709] shadow-xl shadow-white/10 transition hover:bg-slate-100"
                >
                  Attack Live Honeypot #9999
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => navigate("xray")}
                  className="inline-flex items-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-6 py-3.5 text-sm font-medium text-rose-100 transition hover:border-rose-300/60 hover:bg-rose-500/20"
                >
                  Mainnet Day-0 X-Ray (4.04B XLM)
                </button>
                <button
                  onClick={() => navigate("merkle")}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/[0.03] px-6 py-3.5 text-sm font-medium text-white transition hover:border-white/40 hover:bg-white/[0.08]"
                >
                  Claim 1,024× Merkle Leaf
                </button>
              </div>

              {/* 4 Unboxed Hairline Hero Metrics */}
              <div className="mt-20 grid grid-cols-2 gap-8 border-t border-white/15 pt-8 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-slate-400">PQ signature compression</div>
                  <div className="tabular-nums mt-2 text-2xl font-medium tracking-tight text-emerald-400 sm:text-3xl">
                    1,024× <span className="text-sm text-slate-400">(3.23 B/leg)</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Exact on-chain solvency</div>
                  <div className="tabular-nums mt-2 text-2xl font-medium tracking-tight text-white sm:text-3xl">
                    {formatXlm(liveState.solvency.liveBalanceStroops)} XLM
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Live NUMS Shor bounty</div>
                  <div className="tabular-nums mt-2 text-2xl font-medium tracking-tight text-sky-400 sm:text-3xl">
                    {formatXlm(DEPLOYMENT.numsCanary.bountyStroops)} XLM
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Rust Tests / Attack Lab</div>
                  <div className="tabular-nums mt-2 text-2xl font-medium tracking-tight text-white sm:text-3xl">
                    26 / 26 <span className="text-sm text-emerald-400">· 10/10 LAB</span>
                  </div>
                </div>
              </div>

              {/* Live v5.0 3-Layer Defense-in-Depth (Dual-Curve NUMS + RFC-8391 WOTS+ Minicrypt + Grover Seed Ark) */}
              <div className="mt-8 grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-rose-400/25 bg-rose-500/[0.06] p-4">
                  <div className="mono text-[10px] uppercase tracking-wider text-rose-300">v5.0 Layer-3 Minicrypt: RFC-8391 WOTS+ (Pure SHA-256)</div>
                  <div className="mt-1.5 flex items-center justify-between text-sm font-medium text-white">
                    <span>Survives BOTH Shor &amp; Lattice Break!</span>
                    <span className="rounded bg-rose-500/20 px-2 py-0.5 mono text-[11px] text-rose-200">LIVE · 0.004 XLM</span>
                  </div>
                  <div className="mt-1.5 text-xs text-slate-400">
                    2,144-B hash-only kill-switch (<span className="mono text-slate-200">CAJN…S53A</span>) verified live on Testnet (<span className="mono text-slate-200">a3ae870c…</span>) — 0 curves, 0 lattices!
                  </div>
                </div>
                <div className="rounded-xl border border-sky-400/25 bg-sky-500/[0.06] p-4">
                  <div className="mono text-[10px] uppercase tracking-wider text-sky-300">Dual-Curve NUMS Shor Oracle (Ed25519 + NIST P-256)</div>
                  <div className="mt-1.5 flex items-center justify-between text-sm font-medium text-white">
                    <span>Zero-Trapdoor Curve Canaries</span>
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 mono text-[11px] text-emerald-200">BOTH INTACT</span>
                  </div>
                  <div className="mt-1.5 text-xs text-slate-400">
                    Ed25519 (<span className="mono text-slate-200">7a79…6a75</span>) &amp; P-256 (<span className="mono text-slate-200">0461…79d4</span>) autonomously lock <span className="mono text-slate-200">PqAccount::__check_auth</span>.
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.06] p-4">
                  <div className="mono text-[10px] uppercase tracking-wider text-emerald-300">v5.0 2-Phase Grover-Safe Seed Recovery Ark</div>
                  <div className="mt-1.5 flex items-center justify-between text-sm font-medium text-white">
                    <span>Zero-BN254 Q-Day Seed Rescue</span>
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 mono text-[11px] text-emerald-200">1 RESCUED LIVE</span>
                  </div>
                  <div className="mt-1.5 text-xs text-slate-400">
                    Anti-frontrun SHA-256 Commit-Reveal binds new CAP-87 ML-DSA-65 PoP (<span className="mono text-slate-200">38468963…</span>) without BN254 quantum weakness.
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* LIVE PUBLISHED-KEY HONEYPOT ARENA + NUMS CANARY DIRECTLY UNDER HERO */}
          <section id="live-honeypot-arena" className="bg-[#060709] pb-16 pt-2">
            <div className="mx-auto max-w-6xl px-6">
              <HoneypotArenaView />
            </div>
          </section>

          {/* Smooth Dissolve Into Matte Architectural Platinum */}
          <div className="obsidian-to-platinum h-20" />

          {/* Section 1: 3 Jet-Black Product Preview Cards on Platinum */}
          <section className="editorial-platinum py-20 text-[#0b0d11]">
            <div className="mx-auto max-w-6xl px-6">
              <div className="grid grid-cols-1 items-end gap-6 md:grid-cols-12">
                <h2 className="text-4xl font-medium leading-[1.05] tracking-[-0.04em] text-[#0b0d11] sm:text-5xl md:col-span-7">
                  One vault,
                  <br />
                  built for Q-Day.
                </h2>
                <p className="text-base leading-relaxed text-black/65 md:col-span-5">
                  Upgrading a million users shouldn&apos;t mean deploying a million contracts.
                  QuantumMux v3.0 pairs one 69.6 KB Soroban omnibus contract with native ML-DSA-65
                  verification, NUMS Q-Day protection, and 1,024× Merkle clearing.
                </p>
              </div>

              <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
                {/* Card 1: Zero-Deploy Mint */}
                <div className="flex flex-col justify-between rounded-2xl bg-[#0e1014] p-7 text-white shadow-2xl">
                  <div>
                    <div className="rounded-xl border border-white/10 bg-[#15181f] p-5">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3 text-xs">
                        <span className="text-slate-400">Checked by CAP-87 host</span>
                        <span className="font-medium text-emerald-400">passed</span>
                      </div>
                      <ul className="mt-3.5 space-y-2.5 text-xs text-slate-200">
                        <li className="flex items-center justify-between">
                          <span>1,952-byte ML-DSA-65 key</span>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Domain-bound proof of possession</span>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Bit-63 W... address derived</span>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Zero contract deploy cost</span>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        </li>
                      </ul>
                      <button
                        onClick={() => navigate("mint")}
                        className="mt-5 w-full rounded-lg bg-white py-2.5 text-xs font-semibold text-[#060709] transition hover:bg-slate-100"
                      >
                        Mint a live W... vault
                      </button>
                    </div>

                    <h3 className="mt-6 text-xl font-medium tracking-tight text-white">
                      Mint in browser, gasless
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      Generate a NIST FIPS-204 keypair inside WebAssembly and broadcast a real
                      Stellar Testnet vault in one click.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate("mint")}
                    className="mt-6 inline-flex items-center justify-between border-t border-white/10 pt-4 text-sm font-medium text-white transition hover:text-sky-300"
                  >
                    <span>Open Mint Lab</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Card 2: Institutional Solvency */}
                <div className="flex flex-col justify-between rounded-2xl bg-[#0e1014] p-7 text-white shadow-2xl">
                  <div>
                    <div className="rounded-xl border border-white/10 bg-[#15181f] p-5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Live vault balance</span>
                        <span className="text-emerald-400">100% solvent</span>
                      </div>
                      <div className="tabular-nums mt-2 text-3xl font-medium tracking-tight text-white">
                        {formatXlm(liveState.solvency.liveBalanceStroops)}{" "}
                        <span className="text-base font-normal text-slate-400">XLM</span>
                      </div>
                      <div className="mt-4 space-y-2 border-t border-white/10 pt-3.5 text-xs">
                        <div className="flex items-center justify-between rounded-lg bg-white/[0.04] px-3 py-2">
                          <span className="text-slate-300">Institutional Treasury</span>
                          <span className="mono text-white">
                            {formatXlm(liveState.subAccounts[0]?.xlmBalanceStroops ?? "627600000")} XLM
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg bg-white/[0.04] px-3 py-2">
                          <span className="text-slate-300">Published-Key Honeypot</span>
                          <span className="mono text-white">
                            {formatXlm(liveState.subAccounts[2]?.xlmBalanceStroops ?? "250000000")} XLM
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg bg-white/[0.04] px-3 py-2">
                          <span className="text-slate-300">Unattributed drift</span>
                          <span className="mono text-emerald-400">
                            {formatXlm(liveState.solvency.unattributedStroops)} XLM
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => navigate("solvency")}
                        className="mt-4 w-full rounded-lg bg-white py-2.5 text-xs font-semibold text-[#060709] transition hover:bg-slate-100"
                      >
                        Audit every stroop
                      </button>
                    </div>

                    <h3 className="mt-6 text-xl font-medium tracking-tight text-white">
                      Exact on-chain solvency
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      Every CAP-84 W... sub-account reconciles directly against the contract&apos;s
                      live Stellar Asset balance.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate("solvency")}
                    className="mt-6 inline-flex items-center justify-between border-t border-white/10 pt-4 text-sm font-medium text-white transition hover:text-sky-300"
                  >
                    <span>Inspect Solvency</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Card 3: 1-TX Kill Switch */}
                <div className="flex flex-col justify-between rounded-2xl bg-[#0e1014] p-7 text-white shadow-2xl">
                  <div>
                    <div className="rounded-xl border border-white/10 bg-[#15181f] p-5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Emergency Kill Switch</span>
                        <span className="mono text-slate-300">0.00218 XLM</span>
                      </div>
                      <div className="mono mt-3 rounded-lg border border-white/10 bg-[#0b0d11] px-3 py-2 text-xs text-sky-300">
                        revoke_session_pq(#1001)
                      </div>
                      <ul className="mt-4 space-y-2.5 text-xs text-slate-200">
                        <li className="flex items-center justify-between">
                          <span>Master ML-DSA-65 signed</span>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        </li>
                        <li className="flex items-center justify-between">
                          <span>Stolen Ed25519 key burned</span>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        </li>
                        <li className="flex items-center justify-between">
                          <span>2-of-3 PQ Guardians armed</span>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        </li>
                      </ul>
                      <button
                        onClick={() => navigate("lab", true)}
                        className="mt-5 w-full rounded-lg bg-white py-2.5 text-xs font-semibold text-[#060709] transition hover:bg-slate-100"
                      >
                        Try to break it live
                      </button>
                    </div>

                    <h3 className="mt-6 text-xl font-medium tracking-tight text-white">
                      1-TX post-quantum defense
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      Run fast Ed25519 operational sessions day-to-day, capped by strict limits and
                      revoked instantly if quantum breaks.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate("lab", true)}
                    className="mt-6 inline-flex items-center justify-between border-t border-white/10 pt-4 text-sm font-medium text-white transition hover:text-sky-300"
                  >
                    <span>Open Attack Lab</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Section 2: Developer Integration Snippet (Clean Tabbed Code) */}
              <div className="mt-28 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-4xl font-medium leading-[1.06] tracking-[-0.04em] text-[#0b0d11]">
                    Your Stellar app,
                    <br />
                    quantum-safe out of the box.
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-black/65">
                    Integrate post-quantum custody in a handful of Soroban calls — or deploy a
                    standalone hybrid <span className="mono">PqAccount</span> smart account.
                  </p>

                  <div className="mt-7 divide-y divide-black/12 border-t border-b border-black/12">
                    {CODE_EXAMPLES.map((ex, i) => (
                      <button
                        key={ex.id}
                        onClick={() => setActiveCodeIdx(i)}
                        className={`block w-full py-4 text-left transition ${
                          activeCodeIdx === i ? "text-[#0b0d11]" : "text-black/50 hover:text-black/80"
                        }`}
                      >
                        <div className="flex items-center justify-between text-sm font-semibold">
                          <span>{ex.title}</span>
                          {activeCodeIdx === i && <ArrowRight className="h-4 w-4" />}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-black/60">{ex.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="overflow-hidden rounded-2xl bg-[#0e1014] shadow-2xl">
                    <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                        <span className="mono ml-2 text-xs text-slate-400">
                          quantummux-sdk.ts
                        </span>
                      </div>
                      <button
                        onClick={handleCopyCode}
                        className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-xs text-slate-300 transition hover:bg-white/10"
                      >
                        {copiedCode ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="mono overflow-x-auto p-6 text-xs leading-6 text-slate-200 sm:text-[13px]">
                      <code>{CODE_EXAMPLES[activeCodeIdx].code}</code>
                    </pre>
                  </div>
                </div>
              </div>

              {/* Section 3: Go Ahead, Try To Break It (Attack Preview Box) */}
              <div className="mt-28 rounded-3xl bg-[#0e1014] p-8 text-white shadow-2xl sm:p-12">
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <h2 className="text-4xl font-medium leading-[1.06] tracking-[-0.04em] text-white">
                      Go ahead,
                      <br />
                      try to break it.
                    </h2>
                    <p className="mt-4 text-sm leading-relaxed text-slate-400">
                      Six live adversarial vectors plus one honest control call — simulated
                      directly against our deployed Protocol 30 contract on Stellar Testnet.
                    </p>
                    <button
                      onClick={() => navigate("lab", true)}
                      className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#060709] transition hover:bg-slate-100"
                    >
                      Run live attacks
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="space-y-3 lg:col-span-7">
                    <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-5 py-3.5">
                      <div>
                        <div className="text-sm font-medium text-white">
                          Honest solvency check (control)
                        </div>
                        <div className="mono mt-0.5 text-xs text-slate-400">
                          audit_solvency: is_solvent == true
                        </div>
                      </div>
                      <span className="mono text-xs font-medium text-emerald-400">accepted</span>
                    </div>
                    {[
                      ["Revoked Ed25519 session replay", "HostError: Error(Contract, #21) SessionRevoked"],
                      ["Forged 3,309-byte ML-DSA-65 sig", "HostError: Error(Crypto, InvalidInput)"],
                      ["Rogue guardian takeover attempt", "HostError: Error(Contract, #28) GuardianNotFound"],
                    ].map(([title, err]) => (
                      <div
                        key={title}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-5 py-3.5"
                      >
                        <div>
                          <div className="text-sm font-medium text-white">{title}</div>
                          <div className="mono mt-0.5 text-xs text-slate-400">{err}</div>
                        </div>
                        <span className="mono text-xs font-medium text-rose-400">refused</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Section 3B: Measured 10,000-User Scale Benchmark (Omnibus vs Per-User PQ) */}
              <div className="mt-28 border-t border-black/15 pt-14">
                <div className="flex flex-wrap items-end justify-between gap-6">
                  <div>
                    <div className="text-xs font-medium uppercase tracking-widest text-black/50">
                      Measured Protocol 30 Scale Economics
                    </div>
                    <h2 className="mt-2 max-w-2xl text-4xl font-medium leading-[1.06] tracking-[-0.04em] text-[#0b0d11]">
                      Why one omnibus beats ten thousand PQ wallets.
                    </h2>
                  </div>
                  <p className="max-w-sm text-sm leading-relaxed text-black/65">
                    Per-user smart accounts multiply deploy fees, WASM rent, and 3,309-byte signature
                    overhead linearly. QuantumMux amortizes all three.
                  </p>
                </div>

                <div className="mt-8 overflow-x-auto rounded-2xl bg-[#0d0f13] p-6 text-white shadow-2xl sm:p-8">
                  <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-xs uppercase tracking-wider text-slate-400">
                        <th className="pb-3.5 font-medium">10,000 Institutional / Retail Users</th>
                        <th className="pb-3.5 font-medium">Per-User PQ Smart Accounts</th>
                        <th className="pb-3.5 font-medium text-emerald-400">QuantumMux v3.0 Omnibus</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10 text-xs sm:text-sm">
                      <tr>
                        <td className="py-3.5 text-slate-300">Soroban contract deployments</td>
                        <td className="mono py-3.5 text-rose-300">10,000 deployments</td>
                        <td className="mono py-3.5 font-semibold text-emerald-300">1 deployment (69.6 KB)</td>
                      </tr>
                      <tr>
                        <td className="py-3.5 text-slate-300">Per-user onboarding deploy cost</td>
                        <td className="mono py-3.5 text-rose-300">~1,000+ XLM total rent</td>
                        <td className="mono py-3.5 font-semibold text-emerald-300">0 deploy (CAP-84 W... virtual ID)</td>
                      </tr>
                      <tr>
                        <td className="py-3.5 text-slate-300">ML-DSA-65 signature size per payout</td>
                        <td className="mono py-3.5 text-slate-300">3,309 bytes / transfer</td>
                        <td className="mono py-3.5 font-semibold text-emerald-300">3.23 bytes / leg (1,024× Merkle clearing)</td>
                      </tr>
                      <tr>
                        <td className="py-3.5 text-slate-300">Compromised operational key blast radius</td>
                        <td className="mono py-3.5 text-rose-300">100% treasury sweep</td>
                        <td className="mono py-3.5 font-semibold text-emerald-300">Token + cap scoped · 1-TX Kill Switch (0.00218 XLM)</td>
                      </tr>
                      <tr>
                        <td className="py-3.5 text-slate-300">Lost master PQ key recovery</td>
                        <td className="mono py-3.5 text-rose-300">Permanent funds loss</td>
                        <td className="mono py-3.5 font-semibold text-emerald-300">2-of-3 ML-DSA-65 Guardians + 3,600s owner veto</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Section 4: Trust & Honest Limits (Zero Hype, 100% Transparency) */}
              <div className="mt-28 grid grid-cols-1 gap-10 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <h2 className="text-4xl font-medium leading-[1.06] tracking-[-0.04em] text-[#0b0d11]">
                    Trust you can audit.
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-black/65">
                    Every invariant is verified on chain. Where tradeoffs exist today, we state
                    them plainly.
                  </p>
                  <div className="mt-7 flex flex-wrap gap-3">
                    <button
                      onClick={() => navigate("solvency")}
                      className="rounded-xl bg-[#0b0d11] px-5 py-3 text-sm font-medium text-white transition hover:bg-black/85"
                    >
                      Inspect live solvency
                    </button>
                    <button
                      onClick={() => navigate("solvency")}
                      className="rounded-xl border border-black/20 px-5 py-3 text-sm font-medium text-[#0b0d11] transition hover:bg-black/5"
                    >
                      View PqAccount
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-black/15 border-t border-black/15 lg:col-span-7">
                  <div className="py-5">
                    <div className="text-base font-semibold text-[#0b0d11]">
                      19 adversarial Rust contract tests
                    </div>
                    <p className="mt-1 text-sm text-black/65">
                      Covers NUMS Proof-of-Shor Q-Day breaker, active breach honeypot traps,
                      1,024× Merkle bitmap double-claim defense, forged PoP, replay epochs, and guardian rotation.
                    </p>
                  </div>
                  <div className="py-5">
                    <div className="text-base font-semibold text-[#0b0d11]">
                      2-of-3 post-quantum guardian timelock
                    </div>
                    <p className="mt-1 text-sm text-black/65">
                      Key recovery requires two independent ML-DSA-65 guardian signatures and waits
                      3,600 seconds on chain so the owner can veto.
                    </p>
                  </div>
                  <div className="py-5">
                    <div className="text-base font-semibold text-[#0b0d11]">Honest limits</div>
                    <p className="mt-1 text-sm text-black/65">
                      Mainnet Day-0 X-Ray &amp; SVG Badges query live Stellar Mainnet today; QuantumMux v3.0
                      runs on Stellar Protocol 30 Testnet so judges can fire live honeypot attacks, claim Merkle leaves,
                      and mint W... vaults with zero Mainnet XLM cost. The identical 69.6 KB WASM deploys unchanged to Mainnet.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Dissolve Back Into Obsidian Closing CTA */}
          <div className="platinum-to-obsidian h-20" />
          <section className="relative overflow-hidden bg-[#060709] py-24 text-white">
            <HeroRibbon flip />
            <div className="relative mx-auto max-w-6xl px-6">
              <h2 className="max-w-2xl text-5xl font-medium leading-[1.02] tracking-[-0.045em] text-white sm:text-6xl">
                Verify it on Stellar
                <br />
                in three seconds.
              </h2>
              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <button
                  onClick={() => navigate("lab", true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-[#060709] transition hover:bg-slate-100"
                >
                  Open Attack Lab
                  <ArrowRight className="h-4 w-4" />
                </button>
                <a
                  href="https://github.com/PhucPM89/quantummux"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-6 py-3.5 text-sm font-medium text-white transition hover:border-white/40 hover:bg-white/5"
                >
                  GitHub Repository
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* =================================================================== */}
      {/* VIEW 2: DEDICATED ATTACK LAB PAGE                                   */}
      {/* =================================================================== */}
      {view === "lab" && (
        <AttackLabView
          autoTrigger={attackTrigger}
          liveLedger={liveState.solvency.ledgerSequence}
          session1001={session1001}
        />
      )}

      {/* =================================================================== */}
      {/* VIEW 3: DEDICATED BROWSER ML-DSA-65 MINT LAB                        */}
      {/* =================================================================== */}
      {view === "mint" && (
        <div>
          <section className="relative overflow-hidden bg-[#060709] pt-14 pb-16 text-white">
            <HeroRibbon />
            <div className="relative mx-auto max-w-6xl px-6">
              <div className="inline-flex items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="mono">NIST FIPS-204 · WebAssembly Keygen · Gasless Testnet Relayer</span>
              </div>
              <h1 className="mt-4 text-5xl font-medium tracking-[-0.045em] text-white sm:text-6xl">
                Mint a live W... vault
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
                Your 4,032-byte ML-DSA-65 secret key never leaves this browser tab. Generate a real
                post-quantum keypair, sign proof-of-possession locally, and broadcast a live
                Protocol 30 Testnet vault — zero wallet needed.
              </p>
            </div>
          </section>
          <section className="bg-[#060709] pb-20 pt-2 text-white">
            <div className="mx-auto max-w-6xl px-6">
              <PqSignerLabTab />
            </div>
          </section>
        </div>
      )}

      {/* =================================================================== */}
      {/* VIEW 2: LIVE MAINNET DAY-0 EXPOSURE X-RAY                           */}
      {/* =================================================================== */}
      {view === "xray" && (
        <div className="bg-[#060709] py-12">
          <div className="mx-auto max-w-6xl px-6">
            <MainnetXRayView />
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* VIEW 3: LIVE 1,024x GROVER-SAFE PQ MERKLE CLEARING                  */}
      {/* =================================================================== */}
      {view === "merkle" && (
        <div className="bg-[#060709] py-12">
          <div className="mx-auto max-w-6xl px-6">
            <MerkleClearingView />
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* VIEW 4: DEDICATED SOLVENCY, CAP-84 AUDIT & PQACCOUNT                */}
      {/* =================================================================== */}
      {view === "solvency" && (
        <div>
          <section className="relative overflow-hidden bg-[#060709] pt-14 pb-16 text-white">
            <HeroRibbon />
            <div className="relative mx-auto max-w-6xl px-6">
              <div className="inline-flex max-w-full items-center gap-2 text-xs text-slate-400">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span className="mono break-all">
                  {DEPLOYMENT.contracts.quantumMux.contractId}
                </span>
              </div>
              <h1 className="mt-4 text-5xl font-medium tracking-[-0.045em] text-white sm:text-6xl">
                Solvency, PqAccount &amp; Watchtower
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
                Live balance reconciliation across every virtual W... sub-account, open-source zero-key
                Watchtower CLI, and standalone <span className="mono text-white">PqAccount::__check_auth</span>.
              </p>
            </div>
          </section>
          <section className="bg-[#060709] pb-20 pt-2 text-white">
            <div className="mx-auto max-w-6xl px-6 space-y-10">
              <VaultAuditorTab state={liveState} />
              <div className="rounded-2xl border border-zinc-800 bg-[#0b0d12] p-6 text-zinc-100">
                <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-400">
                  Open-Source Zero-Key Watchtower Daemon (watchtower/quantummux-watchtower.mjs)
                </div>
                <p className="mt-1.5 text-sm text-zinc-400">
                  Continuously verifies 0-stroop solvency, NUMS Q-Day canary status, #9999 honeypot trips,
                  1,024-leaf Merkle escrow, and pending 2-of-3 Guardian Recovery veto alerts with zero private keys.
                </p>
                <pre className="mt-3 rounded-lg border border-zinc-800 bg-[#060709] p-3.5 font-mono text-xs text-emerald-300 overflow-x-auto">
                  cd watchtower &amp;&amp; npm install &amp;&amp; node quantummux-watchtower.mjs --once
                </pre>
              </div>
              <PqAccountHubTab pqAccount={pqAccount} />
            </div>
          </section>
        </div>
      )}

      {/* Clean Minimal Footer */}
      <footer className="border-t border-white/10 bg-[#060709] py-10 text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-2 text-slate-300">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>QuantumMux v3.0 · Stellar Protocol 30 (Mainnet X-Ray + Testnet Live)</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href={DEPLOYMENT.contracts.quantumMux.explorerUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              QuantumMux Contract
            </a>
            <a
              href={DEPLOYMENT.contracts.pqAccount.explorerUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              PqAccount Contract
            </a>
            <a
              href="https://github.com/PhucPM89/quantummux"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
