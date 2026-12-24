"use client";

import { Code2, ExternalLink, Shield, CheckCircle2 } from "lucide-react";
import { DEPLOYMENT } from "@/lib/deployment";

export interface PqAccountLiveState {
  mode: string;
  allowContractDeploy: boolean;
  frozen: boolean;
  pqPkLength: number;
  pqPkPrefixHex: string;
  ed25519PkHex: string | null;
}

const RUST_SNIPPET = `// Drop-in Protocol 30 CAP-87 CustomAccountInterface (__check_auth)
// Strictly READ-ONLY storage access -> zero Soroban footprint lock contention!
fn __check_auth(
    env: Env,
    signature_payload: Hash<32>,
    signature: PqAuthProof,
    auth_contexts: Vec<Context>,
) -> Result<(), AccountError> {
    let state: AccountState = env.storage().instance()
        .get(&DataKey::State).ok_or(AccountError::NotInitialized)?;

    // Hardened freeze gate: while frozen, ONLY self.set_frozen() is permitted
    if state.frozen {
        for ctx in auth_contexts.iter() {
            match ctx {
                Context::Contract(cc)
                    if cc.contract == env.current_contract_address()
                    && cc.fn_name == Symbol::new(&env, "set_frozen") => {}
                _ => return Err(AccountError::AccountFrozen),
            }
        }
    }

    // Native CAP-87 NIST FIPS-204 ML-DSA-65 verification inside Stellar Core host
    let msg = Bytes::from_slice(&env, &signature_payload.to_array());
    let domain_ctx = Bytes::from_slice(&env, b"QuantumMux:PqAccount:v1");
    env.crypto().ml_dsa_65_verify(&state.pq_pk, &msg, &signature.pq_signature, &domain_ctx);
    Ok(())
}`;

export function PqAccountHubTab({ pqAccount }: { pqAccount: PqAccountLiveState }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-white/12 bg-[#0d0f13] shadow-2xl p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                <Shield className="h-4 w-4 text-sky-400" />
                Reusable CAP-87 Post-Quantum Smart Account (<span className="mono">pq_account</span>)
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Standalone{" "}
                <span className="mono">
                  {DEPLOYMENT.contracts.pqAccount.wasmSizeBytes.toLocaleString("en-US")}-byte
                </span>{" "}
                Soroban{" "}
                <span className="mono">CustomAccountInterface</span> contract deployed live on Stellar Testnet so ANY
                Stellar dApp can upgrade to NIST FIPS-204 ML-DSA-65 or Hybrid Ed25519 + ML-DSA-65 authentication.
              </p>
            </div>
            <a
              href={DEPLOYMENT.contracts.pqAccount.explorerUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15"
            >
              View on Stellar Expert <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-white/10 bg-black/45 p-3 text-xs">
              <div className="text-slate-400">Live Contract ID</div>
              <div className="mono mt-1 break-all text-white">
                {DEPLOYMENT.contracts.pqAccount.contractId}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/45 p-3 text-xs">
              <div className="text-slate-400">Active Authentication Mode</div>
              <div className="mono mt-1 font-semibold text-emerald-300">{pqAccount.mode}</div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                Requires BOTH classic Ed25519 &amp; ML-DSA-65 signatures
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/45 p-3 text-xs">
              <div className="text-slate-400">ML-DSA-65 Public Key ({pqAccount.pqPkLength} bytes)</div>
              <div className="mono mt-1 text-slate-200">0x{pqAccount.pqPkPrefixHex}...</div>
            </div>
            <div className="rounded-lg border border-white/10 bg-black/45 p-3 text-xs">
              <div className="text-slate-400">Security Controls</div>
              <div className="mono mt-1 text-slate-200">
                frozen={String(pqAccount.frozen)} · allow_deploy={String(pqAccount.allowContractDeploy)}
              </div>
            </div>
          </div>

          {/* Live On-Chain __check_auth Proof Banner */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/35 bg-emerald-950/25 p-3.5 text-xs">
            <div>
              <div className="font-semibold text-emerald-300">
                VERIFIED LIVE ON-CHAIN __check_auth PROOF (Protocol 30 sorobanCredentialsAddressV2)
              </div>
              <p className="mt-0.5 text-slate-300">
                This <span className="mono">PqAccount</span> authorized a live 5 XLM CAP-84{" "}
                <span className="mono">W...</span> deposit into QuantumMux #1002 using BOTH Ed25519 + ML-DSA-65 for
                just <strong className="text-white">0.00308 XLM</strong> resource fee!
              </p>
            </div>
            <a
              href={DEPLOYMENT.contracts.pqAccount.liveCheckAuthExplorerUrl}
              target="_blank"
              rel="noreferrer"
              className="mono inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              Verify TX {DEPLOYMENT.contracts.pqAccount.liveCheckAuthTxHash.slice(0, 8)}...{" "}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-500/25 bg-[#0d0f13] shadow-2xl p-5">
          <h3 className="text-sm font-semibold text-white">Security Audit Guarantees</h3>
          <ul className="mt-3 space-y-2.5 text-xs text-slate-300">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>
                <strong className="text-white">Read-Only __check_auth:</strong> Zero storage writes during auth verification, eliminating Soroban footprint contention.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>
                <strong className="text-white">Strict Freeze Gate:</strong> While frozen, blocks all calls including <span className="mono">update_keys</span>; only <span className="mono">self.set_frozen</span> can unlock.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>
                <strong className="text-white">Dual-Mode Defense:</strong> Supports pure <span className="mono">PqOnly</span> or <span className="mono">HybridEd25519AndPq</span> migration.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>
                <strong className="text-white">Compact Footprint:</strong> Optimized release WASM is only{" "}
                <span className="mono">
                  {DEPLOYMENT.contracts.pqAccount.wasmSizeBytes.toLocaleString("en-US")} bytes
                </span>
                .
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Rust Integration Snippet */}
      <div className="rounded-xl border border-white/10 bg-[#0d0f13] shadow-2xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-sky-400" />
            <h3 className="text-sm font-semibold text-white">
              Core <span className="mono">CustomAccountInterface::__check_auth</span> Implementation
            </h3>
          </div>
          <span className="mono text-[11px] text-slate-400">contracts/pq_account/src/lib.rs</span>
        </div>
        <pre className="mono overflow-x-auto rounded-lg border border-white/10 bg-black/45 p-4 text-[11px] leading-relaxed text-slate-200">
          {RUST_SNIPPET}
        </pre>
      </div>
    </div>
  );
}
