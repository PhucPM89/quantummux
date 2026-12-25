# AGENTS.md — QuantumMux Engineering & Verification Guide

This file documents architecture, invariants, and exact verification commands for coding agents and human reviewers working on **QuantumMux** (Stellar Protocol 30 — CAP-84 `W...` + CAP-87 `ML-DSA-65`).

## Core Invariants (DO NOT BREAK)

1. **Bit-63 Namespace Separation (`contracts/quantum_mux/src/lib.rs`):**
   - `DERIVED_SUB_ID_FLAG = 1u64 << 63`.
   - `compute_derived_sub_id` MUST always set bit 63 (`[2^63, 2^64 - 1]`).
   - `register_managed_sub` MUST reject `sub_id == 0 || sub_id >= DERIVED_SUB_ID_FLAG`.
2. **Proof-of-Possession Label Binding:**
   - `build_register_self_payload` hashes `label.to_xdr(env)` and `pq_pk` alongside `sub_id`, `network_id`, and `current_contract_address`. Never remove `label` from the PoP preimage.
3. **Solvency Invariant:**
   - For every token `T`, `token.balance(vault) >= total_accounted(T)`.
   - `credit_direct_muxed_deposit` MUST enforce `amount <= live_balance - total_accounted` and record `AttributedRef(ledger_ref)`.
4. **Scoped Ed25519 Session Isolation & Epoch Replay Defense:**
   - `authorize_session_pq` MUST monotonically increment `session.epoch` and bind `session.epoch` into `build_session_spend_payload` so re-authorizing the same Ed25519 key can never replay an unexpired older signature.
   - `spend_session_ed25519` MUST verify `!sub.frozen`, `!session.revoked`, `now <= session.expires_at`, `session.token == token`, `amount <= session.max_per_tx`, `spent + amount <= session.max_total`, `ed25519_verify`, AND `check_and_record_token_spend`.
   - `revoke_session_pq` MUST remain callable even when `sub.frozen == true` so compromised session keys can always be burned immediately.
   - `rotate_pq_key` and `set_guardians_pq` MUST automatically call `remove_recovery(&env, sub_id)` to clear any stale pending guardian recovery.
5. **Read-Only `PqAccount::__check_auth` (`contracts/pq_account/src/lib.rs`):**
   - `__check_auth` MUST NOT write to contract storage (prevents Soroban footprint contention).
   - When `state.frozen == true`, `__check_auth` MUST reject every `Context` except `Context::Contract(cc)` where `cc.contract == self` and `cc.fn_name == "set_frozen"`.
6. **Protocol 30 Host Compatibility:**
   - `soroban-sdk = "30.0.0"`, build target `wasm32v1-none`.
   - Exported contract function names MUST be `<= 32` characters (Soroban symbol limit).
   - Pure NIST FIPS-204 ML-DSA-65 context strings:
     - `QuantumMux`: `b"QuantumMux:v1"`
     - `PqAccount`: `b"QuantumMux:PqAccount:v1"`

## Exact Commands

```bash
# 1. Run Rust unit & adversarial security tests (must be 22/22 PASS, 0 warnings)
cargo test --workspace

# 2. Build optimized Protocol 30 WASM binaries
stellar contract build

# 3. Audit live Stellar Testnet deployment without private keys
cd scripts && node verify-live-testnet.mjs

# 4. Build Next.js live dashboard
cd web && npm run build
```

## Secret Hygiene

- Never commit `.secrets.local.json`, `.env`, or `.env.local` (all listed in `.gitignore`).
- Public deployment metadata lives strictly in `deployments/testnet.json` (contains only public keys, contract IDs, `W...` addresses, and public TX hashes).

- v5.0 `MinicryptWotsArk` (`contracts/minicrypt_ark`): `CBN7RMRLQOTW5ZS2TFRWTUQQSOW25RR4G4MEFRFV4SU4QQXH4VCRCBCD` (RFC-8391 WOTS+ pure SHA-256 sweep TX `a3ae870c...` + 2-phase Grover-safe seed recovery TX `38468963...`).
- **Verified v5.0 Totals**: 26/26 Rust tests PASS (`19` `quantum_mux` + `5` `pq_account` + `2` `minicrypt_ark`) | 10/10 Live Attack Lab PASS | 0 stroops solvency drift | Demo Video: https://youtu.be/11OKNhNHQyU
