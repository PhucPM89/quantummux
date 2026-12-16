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

export function PqSignerLabTab() {
  const [label, setLabel] = useState("Judge Sovereign PQ Vault");
  const [keys, setKeys] = useState<GeneratedKeyState | null>(null);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [signature, setSignature] = useState<Uint8Array | null>(null);
  const [signMs, setSignMs] = useState<number | null>(null);
  const [verifyRes, setVerifyRes] = useState<VerifyResponse | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateKey = () => {
    setError(null);
    setPreview(null);
    setSignature(null);
    setVerifyRes(null);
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

      // Sign live inside the browser using pure NIST FIPS-204 ML-DSA-65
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
        sigCopy[77] ^= 0x01; // Flip 1 bit out of 26,472 bits!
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

  return (
    <div className="space-y-6">
      {/* Header Explanation */}
      <div className="rounded-xl border border-sky-500/30 bg-gradient-to-r from-sky-950/40 via-[#0b1120] to-emerald-950/30 p-5">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-sky-500/15 p-2.5 text-sky-400">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Live Browser NIST FIPS-204 <span className="mono text-sky-400">ML-DSA-65</span> Signer → Stellar Protocol 30 CAP-87 Host Verifier
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Zero mocks. Generate a genuine lattice-based <span className="mono">ML-DSA-65</span> keypair right in
              your browser (<span className="mono">1,952 B</span> public key, <span className="mono">3,309 B</span>{" "}
              signature), derive your collision-proof bit-63 CAP-84 <span className="mono">W...</span> address from
              live Stellar Testnet, sign the canonical payload in-browser, and verify it directly inside{" "}
              <strong className="text-sky-300">Stellar Core Protocol 30&apos;s native CAP-87 host function</strong>{" "}
              (<span className="mono">env.crypto().ml_dsa_65_verify</span>).
            </p>
          </div>
        </div>
      </div>

      {/* 3-Step Interactive Pipeline */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Step 1: Keygen */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0b1120] p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                STEP 1
              </span>
              <KeyRound className="h-4 w-4 text-sky-400" />
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-white">
              Generate Browser ML-DSA-65 Keypair
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Runs pure NIST FIPS-204 lattice keygen locally inside your browser tab (secret key never leaves browser).
            </p>
            <div className="mt-3">
              <label className="block text-[11px] text-slate-400">Sub-Account Label (bound into PoP)</label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                maxLength={64}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-[#050811] px-3 py-1.5 text-xs text-white focus:border-sky-500 focus:outline-none"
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
                  <span className="mono">{keys.publicKey.length.toLocaleString()} bytes</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Secret Key:</span>
                  <span className="mono">{keys.secretKey.length.toLocaleString()} bytes (local)</span>
                </div>
                <div className="mono truncate pt-1 text-slate-400">
                  pk: 0x{bytesToHex(keys.publicKey.subarray(0, 18))}...
                </div>
              </div>
            )}
          </div>
          <button
            onClick={handleGenerateKey}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {keys ? "Regenerate ML-DSA-65 Keypair" : "Generate ML-DSA-65 Keypair"}
          </button>
        </div>

        {/* Step 2: Fetch On-Chain Payload + Browser Sign */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0b1120] p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                STEP 2
              </span>
              <PenTool className="h-4 w-4 text-amber-400" />
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-white">
              Derive Bit-63 <span className="mono">W...</span> & Sign Proof-of-Possession
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Calls live Testnet <span className="mono">derive_sub_id</span> &{" "}
              <span className="mono">preview_register_self_msg</span>, then signs locally with context{" "}
              <span className="mono">&quot;QuantumMux:v1&quot;</span>.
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
                  <span className="mono">{signature.length.toLocaleString()} bytes</span>
                </div>
                <div className="pt-1 text-slate-400">
                  <div className="text-[10px] uppercase text-slate-500">Your CAP-84 W... Address</div>
                  <div className="mono break-all text-sky-300">{preview.wAddress}</div>
                </div>
              </div>
            )}
          </div>
          <button
            disabled={!keys || Boolean(loading)}
            onClick={handleFetchPayloadAndSign}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading && !signature ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <PenTool className="h-3.5 w-3.5" />
            )}
            Fetch Canonical Payload & Sign In-Browser
          </button>
        </div>

        {/* Step 3: Live Stellar Testnet Protocol 30 Verification */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0b1120] p-5">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                STEP 3
              </span>
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <h3 className="mt-2.5 text-sm font-semibold text-white">
              Verify Live on Stellar Core Protocol 30
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Submits your browser-signed <span className="mono">3,309 B</span> proof to{" "}
              <span className="mono">soroban-testnet.stellar.org</span> — or flip 1 bit to trigger a real native CAP-87
              host trap!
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
                    : "🛡️ REJECTED BY STELLAR PROTOCOL 30 CAP-87 HOST!"}
                </div>
                <div className="mt-1.5 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">RPC Round-Trip:</span>
                    <span className="mono">{verifyRes.rpcLatencyMs} ms</span>
                  </div>
                  {verifyRes.verified ? (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Measured Resource Fee:</span>
                        <span className="mono text-emerald-300">
                          {verifyRes.minResourceFeeStroops
                            ? `${(Number(verifyRes.minResourceFeeStroops) / 1e7).toFixed(5)} XLM`
                            : "—"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Testnet Ledger:</span>
                        <span className="mono">#{verifyRes.ledgerSequence}</span>
                      </div>
                    </>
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
              Verify Valid ML-DSA-65 Sig on Live Testnet
            </button>
            <button
              disabled={!signature || Boolean(loading)}
              onClick={() => handleVerifyOnStellarCore(true)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Flip 1 Bit (1 / 26,472) & Attack CAP-87 Host
            </button>
          </div>
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 rounded-lg border border-sky-500/30 bg-sky-950/20 px-4 py-3 text-xs text-sky-200">
          <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
          <span>{loading}</span>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Payload Inspector */}
      {preview && (
        <div className="rounded-xl border border-slate-800 bg-[#0b1120] p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">
              Domain-Separated Canonical Payload Bytes ({preview.payloadLength} bytes)
            </span>
            <span className="mono text-sky-400">
              Domain: QMUX:V1:REG_SELF: | Context: &quot;{preview.context}&quot;
            </span>
          </div>
          <div className="mono mt-2 break-all rounded-lg border border-slate-800 bg-[#050811] p-3 text-[11px] text-slate-400">
            0x{preview.payloadHex}
          </div>
        </div>
      )}
    </div>
  );
}
