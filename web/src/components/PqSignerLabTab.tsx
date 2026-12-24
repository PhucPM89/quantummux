"use client";

import { useState } from "react";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import {
  KeyRound,
  PenTool,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Loader2,
  Cpu,
  Rocket,
  ExternalLink,
  ArrowUpRight,
} from "lucide-react";
import { bytesToHex, hexToBytes } from "@/lib/deployment";

const FIPS204_CONTEXT = new TextEncoder().encode("QuantumMux:v1");

interface GeneratedKeyState {
  publicKey: Uint8Array;
  secretKey: Uint8Array;
  keygenMs: number;
}

interface PreviewState {
  subId: string;
  wAddress: string;
  label: string;
  payloadHex: string;
  payloadLength: number;
  context: string;
}

interface VerifyResponse {
  verified: boolean;
  rpcLatencyMs: number;
  minResourceFeeStroops?: string;
  subId?: string;
  label?: string;
  ledgerSequence?: number;
  rpcError?: string;
  tampered?: boolean;
}

interface RelayedTx {
  hash: string;
  ledger: number;
  minResourceFeeStroops: string;
  explorerUrl: string;
}

interface LiveMintState {
  subId: string;
  wAddress: string;
  registerTx: RelayedTx;
  depositTx: RelayedTx;
  withdrawPrep: {
    to: string;
    amountStroops: string;
    nonce: string;
    deadline: string;
    payloadHex: string;
  };
}

interface LiveWithdrawState {
  withdrawTx: RelayedTx;
  remainingBalanceStroops: string;
}

export function PqSignerLabTab() {
  const [label, setLabel] = useState("Judge Sovereign PQ Vault");
  const [keys, setKeys] = useState<GeneratedKeyState | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [signature, setSignature] = useState<Uint8Array | null>(null);
  const [signMs, setSignMs] = useState<number | null>(null);
  const [verifyRes, setVerifyRes] = useState<VerifyResponse | null>(null);
  const [liveMint, setLiveMint] = useState<LiveMintState | null>(null);
  const [liveWithdraw, setLiveWithdraw] = useState<LiveWithdrawState | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateKey = () => {
    setError(null);
    setPreview(null);
    setSignature(null);
    setVerifyRes(null);
    setLiveMint(null);
    setLiveWithdraw(null);
    const t0 = performance.now();
    const kp = ml_dsa65.keygen();
    const elapsed = Math.round((performance.now() - t0) * 10) / 10;
    setKeys({
      publicKey: kp.publicKey,
      secretKey: kp.secretKey,
      keygenMs: elapsed,
    });
  };

  const handleFetchPayloadAndSign = async () => {
    if (!keys) return;
    setError(null);
    setVerifyRes(null);
    setLiveMint(null);
    setLiveWithdraw(null);
    setLoading("Fetching canonical domain payload from live Stellar Testnet RPC...");
    try {
      const resp = await fetch("/api/testnet/simulate-pq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "preview",
          label,
          pqPkHex: bytesToHex(keys.publicKey),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Failed to preview payload");
      setPreview(data);

      const msgBytes = hexToBytes(data.payloadHex);
      const t0 = performance.now();
      const sig = ml_dsa65.sign(msgBytes, keys.secretKey, {
        context: FIPS204_CONTEXT,
      });
      setSignMs(Math.round((performance.now() - t0) * 10) / 10);
      setSignature(sig);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error preparing ML-DSA-65 signature");
    } finally {
      setLoading(null);
    }
  };

  const handleVerifyOnStellarCore = async (tamperBit: boolean) => {
    if (!keys || !preview || !signature) return;
    setError(null);
    setLoading(
      tamperBit
        ? "Flipping 1 bit in 3,309-byte ML-DSA-65 signature & attacking live Protocol 30 CAP-87 host..."
        : "Simulating register_self_pq on LIVE Stellar Testnet Protocol 30 CAP-87 host..."
    );
    try {
      const sigCopy = new Uint8Array(signature);
      if (tamperBit) {
        sigCopy[77] ^= 0x01;
      }
      const resp = await fetch("/api/testnet/simulate-pq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          label: preview.label,
          pqPkHex: bytesToHex(keys.publicKey),
          popSigHex: bytesToHex(sigCopy),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Simulation failed");
      setVerifyRes({ ...data, tampered: tamperBit });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Verification error");
    } finally {
      setLoading(null);
    }
  };

  const handleMintLiveOnTestnet = async () => {
    if (!keys || !preview || !signature) return;
    setError(null);
    setLoading(
      "Broadcasting REAL register_self_pq + 1.00 XLM CAP-84 W... deposit onto Stellar Testnet (~12-18s)..."
    );
    try {
      const resp = await fetch("/api/testnet/relay-pq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mint_and_fund",
          label: preview.label,
          pqPkHex: bytesToHex(keys.publicKey),
          popSigHex: bytesToHex(signature),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Live Testnet relay failed");
      setLiveMint(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Relay failed");
    } finally {
      setLoading(null);
    }
  };

  const handleLiveWithdraw = async () => {
    if (!keys || !liveMint) return;
    setError(null);
    setLoading(
      "Signing 0.50 XLM withdrawal in-browser with ML-DSA-65 & finalizing LIVE on Stellar Testnet (~8s)..."
    );
    try {
      const wdMsgBytes = hexToBytes(liveMint.withdrawPrep.payloadHex);
      const wdSig = ml_dsa65.sign(wdMsgBytes, keys.secretKey, {
        context: FIPS204_CONTEXT,
      });
      const resp = await fetch("/api/testnet/relay-pq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "withdraw_live",
          subId: liveMint.subId,
          deadline: liveMint.withdrawPrep.deadline,
          pqSigHex: bytesToHex(wdSig),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Live withdrawal failed");
      setLiveWithdraw(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Withdrawal relay failed");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-xl border border-white/12 bg-gradient-to-r from-sky-950/40 via-[#0b1120] to-emerald-950/30 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-white/10 p-2.5 text-sky-400">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Live Browser NIST FIPS-204 <span className="mono text-sky-400">ML-DSA-65</span> Signer &amp; Gasless Stellar Testnet Relayer
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Generate a real lattice <span className="mono">ML-DSA-65</span> keypair right in your browser (secret
              key never leaves your tab), derive your bit-63 CAP-84 <span className="mono">W...</span> address, test
              simulation OR <strong className="text-emerald-300">broadcast REAL finalized Stellar Testnet transactions</strong>{" "}
              (register + 1 XLM Testnet drip + browser-signed 0.5 XLM withdrawal) with live Stellar Expert links!
            </p>
          </div>
        </div>
      </div>

      {/* 3-Step Interactive Pipeline */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Step 1 */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white">
                STEP 1
              </span>
              <KeyRound className="h-4 w-4 text-sky-400" />
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-white">
              Generate Browser ML-DSA-65 Keypair
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Pure NIST FIPS-204 keygen in-browser (<span className="mono">1,952 B</span> pk /{" "}
              <span className="mono">4,032 B</span> local sk).
            </p>
            <div className="mt-3">
              <label className="block text-[11px] text-slate-400">Sub-Account Label (bound into PoP)</label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                maxLength={64}
                className="mt-1 w-full rounded-lg border border-white/15 bg-black/45 px-3 py-1.5 text-xs text-white focus:border-sky-500 focus:outline-none"
              />
            </div>
            {keys && (
              <div className="mt-3 space-y-1 rounded-lg border border-emerald-500/25 bg-emerald-950/15 p-2.5 text-[11px]">
                <div className="flex justify-between text-emerald-300">
                  <span>Keygen Time:</span>
                  <span className="mono font-semibold">{keys.keygenMs} ms</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Public Key:</span>
                  <span className="mono">1,952 bytes</span>
                </div>
                <div className="mono truncate pt-1 text-slate-400">
                  pk: 0x{bytesToHex(keys.publicKey.subarray(0, 18))}...
                </div>
              </div>
            )}
          </div>
          <button
            onClick={handleGenerateKey}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-slate-200"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {keys ? "Regenerate ML-DSA-65 Keypair" : "Generate ML-DSA-65 Keypair"}
          </button>
        </div>

        {/* Step 2 */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                STEP 2
              </span>
              <PenTool className="h-4 w-4 text-amber-400" />
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-white">
              Derive Bit-63 <span className="mono">W...</span> &amp; Sign PoP
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Queries live Testnet <span className="mono">derive_sub_id</span> &amp; signs canonical payload with
              context <span className="mono">&quot;QuantumMux:v1&quot;</span>.
            </p>
            {preview && signature && (
              <div className="mt-3 space-y-1.5 rounded-lg border border-amber-500/25 bg-amber-950/15 p-2.5 text-[11px]">
                <div className="flex justify-between text-amber-300">
                  <span>Browser Sign Time:</span>
                  <span className="mono font-semibold">{signMs} ms</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Derived Bit-63 ID:</span>
                  <span className="mono">{preview.subId}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Signature Size:</span>
                  <span className="mono">3,309 bytes</span>
                </div>
                <div className="pt-1 text-slate-400">
                  <div className="text-[10px] uppercase text-slate-500">Your CAP-84 W... Address</div>
                  <div className="mono break-all text-white">{preview.wAddress}</div>
                </div>
              </div>
            )}
          </div>
          <button
            disabled={!keys || Boolean(loading)}
            onClick={handleFetchPayloadAndSign}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <PenTool className="h-3.5 w-3.5" />
            Fetch Canonical Payload &amp; Sign In-Browser
          </button>
        </div>

        {/* Step 3 */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                STEP 3
              </span>
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-white">
              Simulate or Attack CAP-87 Host
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Instant RPC verification or flip 1 bit out of 26,472 bits to trigger a live Stellar Core host trap.
            </p>
            {verifyRes && (
              <div
                className={`mt-3 rounded-lg border p-3 text-[11px] ${
                  verifyRes.verified
                    ? "border-emerald-500/40 bg-emerald-950/25 text-emerald-200"
                    : "border-rose-500/40 bg-rose-950/25 text-rose-200"
                }`}
              >
                <div className="font-semibold">
                  {verifyRes.verified
                    ? "✅ VERIFIED BY STELLAR PROTOCOL 30 CAP-87 HOST!"
                    : "REJECTED BY STELLAR PROTOCOL 30 CAP-87 HOST!"}
                </div>
                <div className="mt-1.5 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">RPC Latency:</span>
                    <span className="mono">{verifyRes.rpcLatencyMs} ms</span>
                  </div>
                  {verifyRes.verified ? (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Testnet Ledger:</span>
                      <span className="mono">#{verifyRes.ledgerSequence}</span>
                    </div>
                  ) : (
                    <div className="mono mt-1 break-all rounded bg-black/40 p-1.5 text-[10px] text-rose-300">
                      {verifyRes.rpcError}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 space-y-2">
            <button
              disabled={!signature || Boolean(loading)}
              onClick={() => handleVerifyOnStellarCore(false)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Simulate Valid Sig on Live Testnet
            </button>
            <button
              disabled={!signature || Boolean(loading)}
              onClick={() => handleVerifyOnStellarCore(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Flip 1 Bit (1 / 26,472) &amp; Attack Host
            </button>
          </div>
        </div>
      </div>

      {/* LIVE GASLESS TESTNET RELAYER PANEL */}
      <div className="rounded-xl border border-emerald-500/40 bg-gradient-to-r from-emerald-950/30 via-[#0b1120] to-sky-950/30 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                STEP 4 — REAL ON-CHAIN FINALITY (ZERO WALLET NEEDED)
              </span>
            </div>
            <h3 className="mt-2 flex items-center gap-2 text-sm font-semibold text-white">
              <Rocket className="h-4 w-4 text-emerald-400" />
              Broadcast Your Own Browser ML-DSA-65 Transactions Live on Stellar Testnet
            </h3>
            <p className="mt-1 text-xs text-slate-300">
              Our gasless Testnet relayer pays the stroop fee, registers your browser-generated ML-DSA-65 vault on-chain,
              drips <strong className="text-white">1.00 Testnet XLM</strong> into your new CAP-84{" "}
              <span className="mono text-white">W...</span> address, and lets you sign a real{" "}
              <strong className="text-white">0.50 XLM</strong> post-quantum withdrawal!
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              disabled={!signature || Boolean(loading) || Boolean(liveMint)}
              onClick={handleMintLiveOnTestnet}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Rocket className="h-4 w-4" />
              {liveMint ? "Vault Minted & Funded!" : "Mint Live W... Vault + Drip 1 XLM"}
            </button>

            {liveMint && !liveWithdraw && (
              <button
                disabled={Boolean(loading)}
                onClick={handleLiveWithdraw}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-400 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-sky-500/20 hover:bg-sky-300 disabled:opacity-40"
              >
                <ArrowUpRight className="h-4 w-4" />
                Sign &amp; Execute Live 0.50 XLM ML-DSA-65 Withdrawal
              </button>
            )}
          </div>
        </div>

        {liveMint && (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-emerald-500/30 bg-black/45 p-3 text-xs">
              <div className="text-[11px] font-semibold text-emerald-400">
                1. FINALIZED register_self_pq (Ledger #{liveMint.registerTx.ledger})
              </div>
              <div className="mono mt-1 text-slate-300">
                Fee: {(Number(liveMint.registerTx.minResourceFeeStroops) / 1e7).toFixed(5)} XLM
              </div>
              <a
                href={liveMint.registerTx.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="mono mt-2 inline-flex items-center gap-1 text-sky-400 hover:underline"
              >
                {liveMint.registerTx.hash.slice(0, 14)}... <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="rounded-lg border border-emerald-500/30 bg-black/45 p-3 text-xs">
              <div className="text-[11px] font-semibold text-emerald-400">
                2. FINALIZED CAP-84 W... 1.00 XLM Deposit (Ledger #{liveMint.depositTx.ledger})
              </div>
              <div className="mono mt-1 text-slate-300">
                Sub-Account #{liveMint.subId.slice(0, 10)}...
              </div>
              <a
                href={liveMint.depositTx.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="mono mt-2 inline-flex items-center gap-1 text-sky-400 hover:underline"
              >
                {liveMint.depositTx.hash.slice(0, 14)}... <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="rounded-lg border border-white/12 bg-black/45 p-3 text-xs">
              {liveWithdraw ? (
                <>
                  <div className="text-[11px] font-semibold text-sky-400">
                    3. FINALIZED ML-DSA-65 Withdrawal (Ledger #{liveWithdraw.withdrawTx.ledger})
                  </div>
                  <div className="mono mt-1 text-emerald-300">
                    Fee: {(Number(liveWithdraw.withdrawTx.minResourceFeeStroops) / 1e7).toFixed(5)} XLM ·
                    Rem: {(Number(liveWithdraw.remainingBalanceStroops) / 1e7).toFixed(2)} XLM
                  </div>
                  <a
                    href={liveWithdraw.withdrawTx.explorerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mono mt-2 inline-flex items-center gap-1 text-sky-400 hover:underline"
                  >
                    {liveWithdraw.withdrawTx.hash.slice(0, 14)}... <ExternalLink className="h-3 w-3" />
                  </a>
                </>
              ) : (
                <>
                  <div className="text-[11px] font-semibold text-amber-300">
                    3. READY FOR BROWSER ML-DSA-65 WITHDRAWAL
                  </div>
                  <p className="mt-1 text-slate-400">
                    Click &quot;Sign &amp; Execute Live 0.50 XLM ML-DSA-65 Withdrawal&quot; above to spend from your
                    own newly funded <span className="mono">W...</span> vault!
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {loading && (
        <div className="flex items-center gap-2 rounded-lg border border-white/12 bg-sky-950/20 px-4 py-3 text-xs text-slate-200">
          <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
          <span>{loading}</span>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {preview && (
        <div className="rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">
              Domain-Separated Canonical Payload Bytes ({preview.payloadLength} bytes)
            </span>
            <span className="mono text-sky-400">
              Domain: QMUX:V1:REG_SELF: | Context: &quot;{preview.context}&quot;
            </span>
          </div>
          <div className="mono mt-2 break-all rounded-lg border border-white/10 bg-black/45 p-3 text-[11px] text-slate-400">
            0x{preview.payloadHex}
          </div>
        </div>
      )}
    </div>
  );
}
