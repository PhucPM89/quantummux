# QuantumMux — Post-Quantum Custody, Proven on Stellar

**Live App (Zero Wallet Required):** https://quantummux.vercel.app  
**Source Code (MIT):** https://github.com/PhucPM89/quantummux  
**Stellar Protocol 30 Contract (`QuantumMux`):** https://stellar.expert/explorer/testnet/contract/CAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6APFE  
**Standalone Smart Account (`PqAccount`):** https://stellar.expert/explorer/testnet/contract/CCKAL4JDNB4KFAWUNHWT6JFMXIYTWDGLMCO45TJKLKVBYKVUOVYED7IL

---

## Why QuantumMux Exists

If a cryptographically relevant quantum computer cracks one Ed25519 key, a classic Stellar treasury drains to **0 XLM in a single 5-second ledger**.

Upgrading to post-quantum smart accounts normally requires deploying and funding a separate contract for every user — `$O(N)` contract bloat, rent deposits, and migration friction.

**QuantumMux solves this in `$O(1)`:** one shared **52 KB Soroban omnibus vault** unites **CAP-84 muxed contract `W...` addresses** with **CAP-87 native NIST FIPS-204 `ML-DSA-65` verification** so up to `2^64` institutional or self-sovereign sub-accounts get post-quantum security with **$0 per-user contract deploy cost**.

---

## Try It Live in 60 Seconds (No Wallet, No Testnet Faucet Needed)

1. **Break It in the Attack Lab** — Open https://quantummux.vercel.app → click **Fire 4 live attacks on Testnet**.  
   - **Check #0 (Control):** `audit_solvency()` → **`accepted`** (proves the contract & RPC are live).  
   - **Attacks #1–#4:** Stolen revoked Ed25519 replay (`Error(Contract, #21)`), Forged 3,309-byte ML-DSA-65 signature (`Error(Crypto, InvalidInput)`), Rogue guardian takeover (`Error(Contract, #28)`), Ghost sub-ID spoof (`Error(Contract, #3)`) → **4 / 4 refused live on Protocol 30 Testnet**.
2. **Mint Your Own Live `W...` Vault** — Click **Mint Vault** → generate a real NIST FIPS-204 `ML-DSA-65` keypair (`1,952 B` pk) inside your browser → sign proof-of-possession locally → broadcast a real gasless Testnet registration + 1 XLM drip with a live Stellar Expert hash.
3. **Verify Independently From Terminal (Zero Keys Required):**
   ```bash
   git clone https://github.com/PhucPM89/quantummux.git
   cd quantummux/scripts && npm ci && node verify-live-testnet.mjs
   ```

---

## Architecture Highlights

- **Zero-Deploy `2^64` Isolation (`CAP-84`):** Managed institutional sub-accounts (`[1 .. 2^63-1]`) and permissionless self-derived bit-63 vaults (`[2^63 .. 2^64-1]`) share one audited contract with exact on-chain solvency reconciliation (`unattributed = 0 XLM`).
- **Native Lattice Cryptography (`CAP-87`):** Verifies 1,952-byte `ML-DSA-65` keys and 3,309-byte signatures natively in Stellar Protocol 30 host functions (`~0.00218–0.00308 XLM` resource fee).
- **Scoped Hot Sessions + 1-TX Kill Switch:** Daily transfers run at full Ed25519 speed under strict per-tx and lifetime caps. If Ed25519 breaks, one Master `ML-DSA-65` transaction (`revoke_session_pq`) permanently burns the compromised hot key.
- **2-of-3 Post-Quantum Guardian Recovery:** Enforces a 3,600-second on-chain timelock so the vault owner can veto any hostile rotation.
- **Standalone `PqAccount` (`__check_auth`):** Hybrid Ed25519 + ML-DSA-65 Soroban custom smart account live alongside the omnibus vault.

---

## Verification Summary

| Proof Layer | Result |
|---|---|
| Adversarial Rust Suite (`cargo test`) | **14 / 14 PASS** (`quantum_mux` 12/12 + `pq_account` 2/2) |
| Independent Live Testnet Audit (`verify-live-testnet.mjs`) | **12 / 12 TXs confirmed · 100% exact solvency** |
| Live Browser Attack Lab | **1 / 1 Control accepted · 4 / 4 Attacks refused** |

---

## Honest Limits

- **Testnet Protocol 30 today:** Live on Stellar Protocol 30 ("Bell") Testnet where CAP-84 and CAP-87 are active; mainnet deployment follows Protocol 30 activation on Stellar Public.
- **Gasless browser relayer scope:** The browser Testnet relayer funds small evaluation drips (`1 XLM`) so judges can test with zero friction; production deployments submit directly from user/institutional fee-bump signers.
