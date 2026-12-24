"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  Layers,
  ShieldCheck,
  ArrowRightLeft,
  Binary,
  Search,
  Loader2,
} from "lucide-react";
import {
  DEPLOYMENT,
  encodeCap84WAddress,
  decodeCap84WAddress,
  formatXlm,
} from "@/lib/deployment";

export interface LiveSubAccount {
  subId: string;
  label: string;
  type: "managed" | "self-derived-bit63";
  wAddress: string;
  xlmBalanceStroops: string;
  pqPkPrefixHex: string;
  nonce?: string;
  frozen?: boolean;
  totalWithdrawals?: number;
  totalInternalTransfers?: number;
}

export interface LiveStatePayload {
  live: boolean;
  fetchedAt?: string;
  solvency: {
    isSolvent: boolean;
    liveBalanceStroops: string;
    totalAccountedStroops: string;
    unattributedStroops: string;
    ledgerSequence: number;
    ledgerTimestamp: string;
  };
  vaultStats: {
    subAccountCount: string;
    adminNonce: string;
    totalPqVerifications: string;
    totalMuxedDeposits: string;
    totalInternalClearings: string;
    totalSessionSpends: string;
  };
  subAccounts: LiveSubAccount[];
}

interface LookupSubResult {
  found: boolean;
  ledger?: number;
  subId: string;
  wAddress: string;
  namespace?: string;
  label?: string;
  nonce?: string;
  frozen?: boolean;
  pqPkLength?: number;
  pqPkPrefixHex?: string;
  totalWithdrawals?: number;
  totalInternalTransfers?: number;
  xlmBalanceStroops?: string;
  session?: {
    epoch: string;
    spentStroops: string;
    maxTotalStroops: string;
    revoked: boolean;
  } | null;
  guardians?: {
    threshold: number;
    total: number;
    timelockSeconds: number;
  } | null;
  error?: string;
}

export function VaultAuditorTab({ state }: { state: LiveStatePayload }) {
  const [subIdInput, setSubIdInput] = useState("1001");
  const [decodeInput, setDecodeInput] = useState<string>(DEPLOYMENT.subAccounts[0].wAddress);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupRes, setLookupRes] = useState<LookupSubResult | null>(null);
  const [lookupErr, setLookupErr] = useState<string | null>(null);

  const handleLookupSub = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? lookupQuery).trim();
    if (!q) return;
    if (overrideQuery) setLookupQuery(overrideQuery);
    setLookupLoading(true);
    setLookupErr(null);
    setLookupRes(null);
    try {
      const resp = await fetch(`/api/testnet/lookup-sub?q=${encodeURIComponent(q)}`, {
        cache: "no-store",
      });
      const data = await resp.json();
      if (!resp.ok) {
        setLookupErr(data.error || "Sub-account lookup failed");
      } else {
        setLookupRes(data);
      }
    } catch (e) {
      setLookupErr(e instanceof Error ? e.message : "Network error");
    } finally {
      setLookupLoading(false);
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  let encodedW = "";
  let encodeErr = "";
  let isBit63Encoded = false;
  try {
    const parsed = BigInt(subIdInput.trim() || "0");
    encodedW = encodeCap84WAddress(DEPLOYMENT.contracts.quantumMux.contractId, parsed);
    isBit63Encoded = (parsed & (1n << 63n)) !== 0n;
  } catch (e) {
    encodeErr = e instanceof Error ? e.message : "Invalid 64-bit unsigned integer";
  }

  let decodedInfo: ReturnType<typeof decodeCap84WAddress> | null = null;
  let decodeErr = "";
  try {
    decodedInfo = decodeCap84WAddress(decodeInput);
  } catch (e) {
    decodeErr = e instanceof Error ? e.message : "Invalid W... StrKey";
  }

  return (
    <div className="space-y-6">
      {/* Solvency & Vault KPI Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
          <div className="flex items-center justify-between text-xs font-medium text-emerald-300">
            <span>ON-CHAIN SOLVENCY INVARIANT</span>
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">
              {formatXlm(state.solvency.liveBalanceStroops)} XLM
            </span>
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              {state.solvency.isSolvent ? "100% SOLVENT" : "CHECK"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Accounted: {formatXlm(state.solvency.totalAccountedStroops)} XLM · Unattributed:{" "}
            {formatXlm(state.solvency.unattributedStroops)} XLM
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-white">
            <span>CAP-87 ML-DSA-65 VERIFICATIONS</span>
            <CheckCircle2 className="h-4 w-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {state.vaultStats.totalPqVerifications}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Native Stellar Protocol 30 host calls (NIST FIPS-204)
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-300">
            <span>VIRTUAL W... SUB-ACCOUNTS</span>
            <Layers className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white">
              {state.vaultStats.subAccountCount}
            </span>
            <span className="text-xs text-slate-400">/ 2⁶⁴ capacity (1 contract)</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Zero extra contract deploys · Bit-63 partitioned
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-300">
            <span>LEDGER & CLEARING</span>
            <ArrowRightLeft className="h-4 w-4 text-purple-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            #{state.solvency.ledgerSequence.toLocaleString("en-US")}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Deposits: {state.vaultStats.totalMuxedDeposits} · Clearings:{" "}
            {state.vaultStats.totalInternalClearings} · Sessions:{" "}
            {state.vaultStats.totalSessionSpends}
          </p>
        </div>
      </div>

      {/* Live CAP-84 W... Sub-Accounts Table */}
      <div className="rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">
              Live Testnet Virtual Sub-Accounts (CAP-84 <span className="mono text-sky-400">W...</span> Addresses)
            </h2>
            <p className="text-xs text-slate-400">
              All sub-accounts share a single QuantumMux vault contract (
              <span className="mono text-slate-300">
                {DEPLOYMENT.contracts.quantumMux.contractId.slice(0, 10)}...
                {DEPLOYMENT.contracts.quantumMux.contractId.slice(-6)}
              </span>
              ) with independent 1,952-byte ML-DSA-65 keys & per-token limits.
            </p>
          </div>
          <a
            href={DEPLOYMENT.contracts.quantumMux.explorerUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15"
          >
            Inspect Contract on Stellar Expert <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-slate-400">
              <tr>
                <th className="pb-2.5 pr-4 font-medium">Sub-Account</th>
                <th className="pb-2.5 pr-4 font-medium">Namespace</th>
                <th className="pb-2.5 pr-4 font-medium">CAP-84 W... Muxed Address</th>
                <th className="pb-2.5 pr-4 font-medium">ML-DSA-65 Key (1,952 B)</th>
                <th className="pb-2.5 text-right font-medium">Live XLM Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {state.subAccounts.map((sub) => (
                <tr key={sub.subId} className="hover:bg-slate-900/40">
                  <td className="py-3 pr-4">
                    <div className="font-semibold text-white">{sub.label}</div>
                    <div className="mono text-[11px] text-slate-400">ID #{sub.subId}</div>
                  </td>
                  <td className="py-3 pr-4">
                    {sub.type === "managed" ? (
                      <span className="rounded-full border border-white/12 bg-white/[0.06] px-2 py-0.5 text-[11px] text-white">
                        Managed [1..2⁶³-1]
                      </span>
                    ) : (
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300">
                        Self-Derived Bit-63
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="mono text-white">
                        {sub.wAddress.slice(0, 14)}...{sub.wAddress.slice(-10)}
                      </span>
                      <button
                        onClick={() => copyText(sub.subId, sub.wAddress)}
                        className="rounded border border-white/15 p-1 text-slate-400 hover:border-sky-500 hover:text-white"
                        title="Copy full W... address"
                      >
                        {copiedKey === sub.subId ? (
                          <Check className="h-3 w-3 text-emerald-400" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    <span className="mono text-slate-400">0x{sub.pqPkPrefixHex}...</span>
                  </td>
                  <td className="py-3 text-right">
                    <span className="mono text-sm font-semibold text-emerald-300">
                      {formatXlm(sub.xlmBalanceStroops)} XLM
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Live On-Chain Sub-Account Lookup (Any W... or Sub-Account ID, incl. newly minted Tab 2 vaults!) */}
        <div className="mt-5 rounded-xl border border-white/10 bg-black/45 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Search className="h-3.5 w-3.5" />
              Live On-Chain Sub-Account Lookup (Paste ANY Sub-Account ID or W... Address — e.g. your Tab 2 Vault!)
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              <button
                onClick={() => handleLookupSub("1001")}
                className="mono rounded border border-white/15 px-2 py-0.5 text-slate-300 hover:border-sky-500 hover:text-white"
              >
                #1001
              </button>
              <button
                onClick={() => handleLookupSub(DEPLOYMENT.subAccounts[2].wAddress)}
                className="mono rounded border border-white/15 px-2 py-0.5 text-slate-300 hover:border-sky-500 hover:text-white"
              >
                Alice W...
              </button>
            </div>
          </div>
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleLookupSub()}
              placeholder="Paste numeric Sub-Account ID or CAP-84 W... address..."
              className="mono flex-1 rounded-lg border border-white/15 bg-[#0d0f13] shadow-2xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <button
              onClick={() => handleLookupSub()}
              disabled={lookupLoading || !lookupQuery.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200 disabled:opacity-40"
            >
              {lookupLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
              Query Live Testnet
            </button>
          </div>
          {lookupErr && <p className="mt-2 text-xs text-rose-400">{lookupErr}</p>}
          {lookupRes && lookupRes.found && (
            <div className="mt-3 grid grid-cols-1 gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-950/15 p-3 text-xs sm:grid-cols-4">
              <div>
                <div className="text-[10px] uppercase text-slate-400">Label &amp; Namespace</div>
                <div className="font-semibold text-white">{lookupRes.label}</div>
                <div className="mono text-[11px] text-white">{lookupRes.namespace}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400">Live XLM Balance</div>
                <div className="mono text-sm font-bold text-emerald-300">
                  {formatXlm(lookupRes.xlmBalanceStroops ?? "0")} XLM
                </div>
                <div className="mono text-[10px] text-slate-400">Ledger #{lookupRes.ledger}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400">ML-DSA-65 Key &amp; Nonce</div>
                <div className="mono text-slate-200">0x{lookupRes.pqPkPrefixHex}...</div>
                <div className="mono text-[10px] text-slate-400">
                  nonce={lookupRes.nonce} · frozen={String(lookupRes.frozen)}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400">Session / Guardians</div>
                <div className="mono text-[11px] text-slate-200">
                  {lookupRes.session
                    ? `Epoch ${lookupRes.session.epoch} (${lookupRes.session.revoked ? "REVOKED" : "ACTIVE"})`
                    : "No session"}
                </div>
                <div className="mono text-[10px] text-purple-300">
                  {lookupRes.guardians
                    ? `Guardians ${lookupRes.guardians.threshold}-of-${lookupRes.guardians.total} (${lookupRes.guardians.timelockSeconds}s)`
                    : "No guardians"}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive CAP-84 W... StrKey Codec */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <Binary className="h-4 w-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-white">
              CAP-84 <span className="mono text-sky-400">W...</span> StrKey Encoder (SEP-23{" "}
              <span className="mono">0xb0</span>)
            </h3>
          </div>
          <label className="block text-xs text-slate-400">
            Enter any 64-bit unsigned Sub-Account ID (try <span className="mono">1001</span>,{" "}
            <span className="mono">999999</span>, or <span className="mono">10426879742424007451</span>)
          </label>
          <input
            type="text"
            value={subIdInput}
            onChange={(e) => setSubIdInput(e.target.value)}
            className="mono mt-2 w-full rounded-lg border border-white/15 bg-black/45 px-3 py-2 text-xs text-white focus:border-sky-500 focus:outline-none"
          />
          {encodeErr ? (
            <p className="mt-2 text-xs text-rose-400">{encodeErr}</p>
          ) : (
            <div className="mt-3 rounded-lg border border-white/10 bg-black/45 p-3">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>
                  Encoded CAP-84 Address (
                  {isBit63Encoded ? "Self-Derived Bit-63 Range" : "Institutional Managed Range"})
                </span>
                <button
                  onClick={() => copyText("encodedW", encodedW)}
                  className="text-sky-400 hover:underline"
                >
                  {copiedKey === "encodedW" ? "Copied!" : "Copy"}
                </button>
              </div>
              <div className="mono mt-1 break-all text-xs text-white">{encodedW}</div>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <Binary className="h-4 w-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">
              CAP-84 <span className="mono text-emerald-400">W...</span> StrKey Decoder & Checksum Auditor
            </h3>
          </div>
          <label className="block text-xs text-slate-400">
            Paste any Stellar Protocol 30 <span className="mono">W...</span> address (verifies CRC16-XModem)
          </label>
          <input
            type="text"
            value={decodeInput}
            onChange={(e) => setDecodeInput(e.target.value)}
            className="mono mt-2 w-full rounded-lg border border-white/15 bg-black/45 px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
          />
          {decodeErr ? (
            <p className="mt-2 text-xs text-rose-400">{decodeErr}</p>
          ) : (
            decodedInfo && (
              <div className="mt-3 space-y-1.5 rounded-lg border border-white/10 bg-black/45 p-3 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Underlying Contract:</span>
                  <span className="mono text-emerald-300">
                    {decodedInfo.contractId.slice(0, 14)}...{decodedInfo.contractId.slice(-8)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">64-bit Muxed ID:</span>
                  <span className="mono font-semibold text-white">
                    {decodedInfo.subId.toString()}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-400">Namespace Partition:</span>
                  <span className="mono text-white">{decodedInfo.namespace}</span>
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* v2.0 Institutional Highlights: Batch PQ Amortization + 2-of-3 PQ Guardians */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">
              AMORTIZED BATCH PQ CLEARING (v2.3)
            </span>
            <a
              href={
                DEPLOYMENT.transactions.find((t) => t.method === "batch_transfer_internal_pq")
                  ?.explorerUrl ?? DEPLOYMENT.contracts.quantumMux.explorerUrl
              }
              target="_blank"
              rel="noreferrer"
              className="mono inline-flex items-center gap-1 text-sky-400 hover:underline"
            >
              Live Batch TX <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <p className="mt-1.5 text-slate-300">
            <span className="mono text-white">batch_transfer_internal_pq</span> settles up to{" "}
            <strong className="text-white">16 virtual W... sub-accounts</strong> under ONE single{" "}
            <span className="mono">3,309 B</span> ML-DSA-65 signature — compressing post-quantum overhead to{" "}
            <strong className="text-emerald-300">~206 bytes / recipient</strong>!
          </p>
        </div>

        <div className="rounded-xl border border-purple-500/25 bg-[#0d0f13] shadow-2xl p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-purple-300">
              M-OF-N POST-QUANTUM GUARDIAN RECOVERY (#1001)
            </span>
            <a
              href={
                DEPLOYMENT.transactions.find((t) => t.method === "set_guardians_pq")?.explorerUrl ??
                DEPLOYMENT.contracts.quantumMux.explorerUrl
              }
              target="_blank"
              rel="noreferrer"
              className="mono inline-flex items-center gap-1 text-purple-300 hover:underline"
            >
              Live Guardian TX <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <p className="mt-1.5 text-slate-300">
            Active on Treasury #1001:{" "}
            <strong className="text-white">
              {DEPLOYMENT.guardians1001.threshold}-of-{DEPLOYMENT.guardians1001.totalGuardians} ML-DSA-65 Guardians
            </strong>{" "}
            with a <span className="mono text-amber-300">{DEPLOYMENT.guardians1001.timelockSeconds}s</span>{" "}
            timelock &amp; owner veto (`cancel_recovery_pq`), eliminating single-key institutional loss risk.
          </p>
        </div>
      </div>

      {/* Verifiable Stellar Testnet Transactions Ledger */}
      <div className="rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">
              {DEPLOYMENT.transactions.length} Verifiable Protocol 30 Live Testnet Transactions
            </h3>
            <p className="text-xs text-slate-400">
              Signed with real <span className="mono">@noble/post-quantum</span> ML-DSA-65 &amp; Ed25519 keys —
              including Amortized Batch PQ Clearing, 2-of-3 Guardians, and live{" "}
              <span className="mono">PqAccount::__check_auth</span>!
            </p>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
            {DEPLOYMENT.transactions.length} / {DEPLOYMENT.transactions.length} FINALIZED
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 text-slate-400">
              <tr>
                <th className="pb-2 pr-3 font-medium">Operation</th>
                <th className="pb-2 pr-3 font-medium">Contract Method</th>
                <th className="pb-2 pr-3 font-medium">Ledger</th>
                <th className="pb-2 pr-3 font-medium">Resource Fee</th>
                <th className="pb-2 pr-3 font-medium">TX Bytes</th>
                <th className="pb-2 text-right font-medium">Explorer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {DEPLOYMENT.transactions.map((tx) => (
                <tr key={tx.hash} className="hover:bg-slate-900/40">
                  <td className="py-2.5 pr-3 font-medium text-slate-200">{tx.label}</td>
                  <td className="py-2.5 pr-3">
                    <span className="mono rounded bg-slate-800/80 px-2 py-0.5 text-[11px] text-white">
                      {tx.method}
                    </span>
                  </td>
                  <td className="mono py-2.5 pr-3 text-slate-400">{tx.ledger}</td>
                  <td className="mono py-2.5 pr-3 text-emerald-300">
                    {(Number(tx.minResourceFeeStroops) / 1e7).toFixed(5)} XLM
                  </td>
                  <td className="mono py-2.5 pr-3 text-slate-400">
                    {tx.txByteSize.toLocaleString("en-US")} B
                  </td>
                  <td className="py-2.5 text-right">
                    <a
                      href={tx.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mono inline-flex items-center gap-1 text-sky-400 hover:underline"
                    >
                      {tx.hash.slice(0, 8)}... <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
