"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Cpu,
  Flame,
  Layers,
  RefreshCw,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { DEPLOYMENT } from "@/lib/deployment";
import { VaultAuditorTab, type LiveStatePayload } from "@/components/VaultAuditorTab";
import { PqSignerLabTab } from "@/components/PqSignerLabTab";
import { QuantumBreachTab, type Session1001State } from "@/components/QuantumBreachTab";
import { PqAccountHubTab, type PqAccountLiveState } from "@/components/PqAccountHubTab";

type TabId = "auditor" | "signer" | "breach" | "account";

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

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>("auditor");
  const [attackTrigger, setAttackTrigger] = useState(0);
  const [liveState, setLiveState] = useState<LiveStatePayload>(FALLBACK_STATE);
  const [session1001, setSession1001] = useState<Session1001State | null>(null);
  const [pqAccount, setPqAccount] = useState<PqAccountLiveState>(FALLBACK_PQ_ACCOUNT);
  const [refreshing, setRefreshing] = useState(false);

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

  const tabs: { id: TabId; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: "auditor",
      label: "CAP-84 W... & Solvency",
      icon: <Layers className="h-4 w-4" />,
    },
    {
      id: "signer",
      label: "Live Browser ML-DSA-65 Lab",
      icon: <Cpu className="h-4 w-4" />,
      badge: "LIVE RPC",
    },
    {
      id: "breach",
      label: "Quantum Breach Simulator",
      icon: <Flame className="h-4 w-4" />,
    },
    {
      id: "account",
      label: "PqAccount (__check_auth)",
      icon: <Shield className="h-4 w-4" />,
    },
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Institutional Command Header */}
      <header className="mb-8 rounded-2xl border border-slate-800/90 bg-[#0b1120]/90 p-6 shadow-2xl shadow-sky-950/20 backdrop-blur">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                STELLAR PROTOCOL 30 (&quot;BELL&quot;) LIVE TESTNET
              </span>
              <span className="mono rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] text-sky-300">
                CAP-84 W... + CAP-87 NIST FIPS-204 ML-DSA-65
              </span>
            </div>

            <h1 className="mt-3 flex items-center gap-2.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              <ShieldCheck className="h-7 w-7 text-sky-400" />
              QuantumMux v2.3
              <span className="text-base font-normal text-slate-400">
                / Zero-Deploy Post-Quantum Omnibus Vault
              </span>
            </h1>
            <p className="mt-1.5 max-w-3xl text-sm text-slate-300">
              One Soroban contract hosts <strong className="text-white">2⁶⁴</strong> virtual{" "}
              <span className="mono text-sky-300">W...</span> sub-accounts secured natively by{" "}
              <strong className="text-white">ML-DSA-65</strong>, paired with scoped Ed25519 operational
              session keys and a 1-transaction post-quantum kill switch.
            </p>

            {/* 5-Second Live Judge Proof Strip (Zero Wallet, Real Stellar Testnet RPC) */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => {
                  setActiveTab("breach");
                  setAttackTrigger((n) => n + 1);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-rose-500 to-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-rose-500/20 transition hover:brightness-110"
              >
                <Flame className="h-4 w-4" />
                Fire 3 Live Quantum Attacks on Testnet (3s Proof)
              </button>
              <button
                onClick={() => setActiveTab("signer")}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
              >
                <Cpu className="h-4 w-4" />
                Mint Live ML-DSA-65 W... Vault in Browser (Gasless · 0 Wallet)
              </button>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <button
              onClick={fetchLiveRpc}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#050811] px-3 py-2 text-xs font-medium text-slate-200 hover:border-sky-500 hover:text-sky-300 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin text-sky-400" : ""}`} />
              {liveState.live ? "Live Testnet RPC Synced" : "Sync Live Testnet RPC"}
            </button>
            <div className="mono flex items-center gap-1.5 text-[11px] text-slate-400">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              soroban-testnet.stellar.org
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="mt-6 flex flex-wrap gap-2 border-t border-slate-800/80 pt-4">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/20"
                    : "border border-slate-800 bg-[#050811] text-slate-300 hover:border-slate-700 hover:text-white"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? "bg-slate-950/20 text-slate-950" : "bg-emerald-500/20 text-emerald-300"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Active Tab Content */}
      <section>
        {activeTab === "auditor" && <VaultAuditorTab state={liveState} />}
        {activeTab === "signer" && <PqSignerLabTab />}
        {activeTab === "breach" && <QuantumBreachTab session1001={session1001} autoRunSignal={attackTrigger} />}
        {activeTab === "account" && <PqAccountHubTab pqAccount={pqAccount} />}
      </section>

      {/* Footer */}
      <footer className="mt-10 border-t border-slate-800/70 pt-5 text-center text-xs text-slate-500">
        QuantumMux · Built for Stellar Hacks: Full Orbit · soroban-sdk 30.0.0 · NIST FIPS-204 ML-DSA-65 +
        SEP-23 CAP-84 W... Muxed Contract Addresses
      </footer>
    </main>
  );
}
