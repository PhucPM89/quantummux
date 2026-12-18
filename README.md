# QuantumMux v2.3 — Zero-Deploy Post-Quantum Omnibus Vault on Stellar Protocol 30

**One Soroban smart contract. $2^{64}$ virtual CAP-84 `W...` sub-accounts. Native CAP-87 NIST FIPS-204 `ML-DSA-65` security. Amortized Batch PQ Clearing (~206 B/leg). 2-of-3 Post-Quantum Guardian Recovery. Scoped Ed25519 Session Keys with Epoch Replay Defense & 1-TX Quantum Kill Switch.**

Built for **Stellar Hacks: Full Orbit** on **Stellar Protocol 30 ("Bell")** using `soroban-sdk 30.0.0`.

- **Live Interactive Web App (Gasless Testnet Relayer + Live RPC Attack Engine):** [https://quantummux.vercel.app](https://quantummux.vercel.app)
- **Live 1080p Demo Video (YouTube Public):** [https://youtu.be/hPm-S_GWJ6I](https://youtu.be/hPm-S_GWJ6I)
- **DoraHacks BUIDL (`#55005`):** [https://dorahacks.io/build/55005](https://dorahacks.io/build/55005)
- **`QuantumMux v2.3` Testnet Contract (47 fns):** [`CAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6APFE`](https://stellar.expert/explorer/testnet/contract/CAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6APFE)
- **`PqAccount` Testnet Contract (`HybridEd25519AndPq`):** [`CCKAL4JDNB4KFAWUNHWT6JFMXIYTWDGLMCO45TJKLKVBYKVUOVYED7IL`](https://stellar.expert/explorer/testnet/contract/CCKAL4JDNB4KFAWUNHWT6JFMXIYTWDGLMCO45TJKLKVBYKVUOVYED7IL)
- **Live On-Chain `PqAccount::__check_auth` TX (Hybrid Ed25519 + ML-DSA-65 → CAP-84 `W...`):** [`75b7fb36...`](https://stellar.expert/explorer/testnet/tx/75b7fb3663b958303760207d0b9c3558d79036e3f09f5c8a506fc74342434beb) (fee: **0.00308 XLM**)

---

## System Architecture

```mermaid
flowchart LR
    U["User / Exchange / Browser<br/>@noble/post-quantum ML-DSA-65"] -->|"1. Sign NIST FIPS-204<br/>(3,309 B sig · ctx QuantumMux:v1)"| QM["QuantumMux Omnibus Vault<br/>1 Contract = 2^64 Virtual W... Accounts"]
    PA["PqAccount Smart Account<br/>CustomAccountInterface::__check_auth<br/>Hybrid Ed25519 + ML-DSA-65"] -->|"CAP-84 W... Deposit<br/>(sorobanCredentialsAddressV2)"| QM

    subgraph Protocol30["Stellar Core Protocol 30 ('Bell') Native Host"]
        CAP84["CAP-84 MuxedAddress (W... / 0xb0)<br/>Bit-63 Partition:<br/>[1..2^63-1] Managed | [2^63..2^64-1] Self-Derived"]
        CAP87["CAP-87 env.crypto().ml_dsa_65_verify<br/>Native NIST FIPS-204 Host (~0.003 XLM)"]
    end

    QM --> CAP84
    QM --> CAP87
    QM --> BATCH["Amortized Batch PQ Clearing<br/>1 Sig -> up to 16 W... Legs (~206 B/leg)"]
    QM --> SESS["Scoped Ed25519 Session Key<br/>Token + Per-TX + Total Cap + Monotonic Epoch<br/>1-TX ML-DSA-65 Kill Switch (0.00217 XLM)"]
    QM --> GUARD["2-of-3 Post-Quantum Guardians<br/>Timelocked Recovery + Owner Veto"]
    QM --> SOLV["Hard Solvency Invariant<br/>live_balance >= total_accounted"]
```

---

## Why QuantumMux?

Institutions, custodians, exchanges, and wallets migrating to post-quantum security face three hard barriers on-chain:
1. **Deployment & State Rent Explosion:** Deploying a separate smart-account contract per user doesn't scale to millions of sub-accounts.
2. **All-or-Nothing Cryptography & Signature Overhead:** Classic Ed25519 accounts are 100% drained if Shor's algorithm extracts the private key, while raw NIST FIPS-204 ML-DSA-65 signatures are `3,309 bytes` each.
3. **Single-Key Institutional Loss Risk:** Losing a single post-quantum master key would permanently lock treasury assets without quantum-safe social/guardian recovery.

**QuantumMux v2.3 solves all three natively on Stellar Protocol 30:**
- **CAP-84 Muxed Contract Addresses (`W...`, SEP-23 version byte `0xb0`):** One deployed `QuantumMux` contract routes deposits and internal zero-rent clearing across up to $2^{64}$ virtual sub-accounts — cleanly partitioned at **bit 63**:
  - `[1 .. 2^63 - 1]`: Managed institutional sub-accounts (dual ML-DSA-65 admin + owner Proof-of-Possession).
  - `[2^63 .. 2^64 - 1]`: Permissionless front-run-proof self-derived PQ sub-accounts (`sha256(pq_pk)[0..8] | (1 << 63)` with label-bound Proof-of-Possession).
- **CAP-87 Native NIST FIPS-204 `ML-DSA-65` (`env.crypto().ml_dsa_65_verify`):** Verifies 3,309-byte lattice-based signatures (`1,952 B` public keys) natively inside the Stellar Core host with context `"QuantumMux:v1"` — measured live on Testnet at just **0.00303 XLM** resource fee!
- **Amortized Batch PQ Clearing (`batch_transfer_internal_pq`):** Settles up to **16 virtual `W...` sub-account transfers** under ONE single `3,309-byte` ML-DSA-65 signature — compressing post-quantum signature overhead down to **~206 bytes/recipient**!
- **M-of-N Post-Quantum Guardian Recovery (`set_guardians_pq`, `initiate_recovery_pq`, `cancel_recovery_pq`, `execute_recovery_pq`):** Protects institutional treasuries with timelocked M-of-N ML-DSA-65 guardian approval (compact 32-byte SHA-256 key hashes on-chain, distinct guardian enforcement, owner veto, auto-clearing stale pending recovery on key/guardian rotation, and auto-revoking old Ed25519 sessions on recovery).
- **Scoped Ed25519 Operational Session Keys + Epoch Replay Defense + 1-TX Post-Quantum Kill Switch:** Master `ML-DSA-65` delegates a single-token, amount-capped, time-bounded Ed25519 key with a monotonic `session.epoch` (eliminating cross-session replay even if the same Ed25519 key is later re-authorized), and burns a compromised key permanently in **1 TX (`0.00217 XLM`)**.
- **Reusable `PqAccount` (`CustomAccountInterface::__check_auth`):** Standalone `10,362-byte` Protocol 30 smart account proven live on Stellar Testnet via `sorobanCredentialsAddressV2` executing a Hybrid Ed25519 + ML-DSA-65 authorized CAP-84 `W...` deposit for just **0.00308 XLM**!
- **Hard On-Chain Solvency Invariant:** `live_balance >= total_accounted` is enforced on every deposit, withdrawal, batch clearing, and out-of-band direct `W...` SAC deposit attribution (`credit_direct_muxed_deposit`).

---

## Live Stellar Testnet Deployment (Protocol 30 — 12/12 Verified TXs)

| Component | Contract ID / Address | Details |
| :--- | :--- | :--- |
| **`QuantumMux v2.3` Vault** | [`CAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6APFE`](https://stellar.expert/explorer/testnet/contract/CAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6APFE) | `52,442 B` optimized WASM · 47 exported functions |
| **`PqAccount` Smart Account** | [`CCKAL4JDNB4KFAWUNHWT6JFMXIYTWDGLMCO45TJKLKVBYKVUOVYED7IL`](https://stellar.expert/explorer/testnet/contract/CCKAL4JDNB4KFAWUNHWT6JFMXIYTWDGLMCO45TJKLKVBYKVUOVYED7IL) | `10,362 B` optimized WASM · `HybridEd25519AndPq` |
| **Native XLM SAC (Testnet)** | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` | Real CAP-84 `W...` deposits & payouts |
| **Sub-Account `#1001` Treasury** | `WAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6AAAAAAAAAAAD5GMS4` | Managed · **77.00 XLM** · 2-of-3 PQ Guardians (3600s) |
| **Sub-Account `#1002` Market Desk** | `WAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6AAAAAAAAAAAD5L5B4` | Managed · **40.00 XLM** |
| **Alice Sovereign PQ (`#18108135230290712884`)** | `WAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6B62NAUGQUNWZGS2B6` | Bit-63 Self-Derived · **15.00 XLM** |

### Verified Live Stellar Testnet Transactions (12/12 Finalized on v2.3)

| # | Operation | Method | Ledger | Resource Fee | TX Explorer |
| :-: | :--- | :--- | :-: | :-: | :--- |
| 1 | Register Managed `#1001` (Dual ML-DSA-65) | `register_managed_sub` | 6313615 | 0.16420 XLM | [`9b105bc9...`](https://stellar.expert/explorer/testnet/tx/9b105bc97d971655f2fae87b69959dc51c315a736763142418f4151b7f1e1f7b) |
| 2 | Register Managed `#1002` (Dual ML-DSA-65) | `register_managed_sub` | 6313617 | 0.16336 XLM | [`14d22783...`](https://stellar.expert/explorer/testnet/tx/14d22783f17b2f72152080bab42f4e52d2741ef548448a37c2f2071829f4a832) |
| 3 | Permissionless Bit-63 Self Registration | `register_self_pq` | 6313618 | 0.16303 XLM | [`d426888d...`](https://stellar.expert/explorer/testnet/tx/d426888deaba5c49797833e173cba38215fafc16327a86e34e1dd25187c92389) |
| 4 | CAP-84 `W...` Deposit 150 XLM → `#1001` | `deposit_muxed` | 6313619 | 0.08994 XLM | [`b71e44d9...`](https://stellar.expert/explorer/testnet/tx/b71e44d940a64fcf4eb7faab7b4792b2099faa956f1632146c997b1b5bfc8b18) |
| 5 | **Amortized Batch PQ Clearing (1 Sig → 2 `W...` Accounts)** | `batch_transfer_internal_pq` | 6313620 | 0.04679 XLM | [`1864e907...`](https://stellar.expert/explorer/testnet/tx/1864e9072ff33573370f0ae28aeea898ba5c425235a965ba2ed059fd0453ba2b) |
| 6 | **CAP-87 Native ML-DSA-65 Withdrawal 20 XLM** | `withdraw_pq` | 6313621 | **0.00303 XLM** | [`ae6c6786...`](https://stellar.expert/explorer/testnet/tx/ae6c6786414c0c1a2153b79cd35cf06a3c2b816f310ffed5b13249cddf4ded32) |
| 7 | **Configure 2-of-3 PQ Guardians (3600s Timelock)** | `set_guardians_pq` | 6313622 | 0.02572 XLM | [`2425f062...`](https://stellar.expert/explorer/testnet/tx/2425f0624d1b699b6d4d31bffc23f9ca31c3f53d7f47e518311446f4fbb43f2f) |
| 8 | Master ML-DSA-65 Authorizes Ed25519 Session (Epoch 1) | `authorize_session_pq` | 6313623 | 0.03363 XLM | [`d96cefe9...`](https://stellar.expert/explorer/testnet/tx/d96cefe90f35c9b438517632537f338a5103fb3a53469129f1ba5ea037ba4af1) |
| 9 | **Scoped Ed25519 Session Spend 3 XLM** | `spend_session_ed25519` | 6313624 | **0.00243 XLM** | [`4fc07f60...`](https://stellar.expert/explorer/testnet/tx/4fc07f606f65aa295216ce463b7ac0145717a44418b4558033d8aa6d58f2c626) |
| 10 | **1-TX Master ML-DSA-65 Kill Switch** | `revoke_session_pq` | 6313626 | **0.00218 XLM** | [`16ad4cf3...`](https://stellar.expert/explorer/testnet/tx/16ad4cf35ca181364c139fe745a471822611da51670fb19718e3dfaadda0069a) |
| 11 | Fund `PqAccount` Smart Account (5 XLM) | `transfer` | 6313628 | 0.06737 XLM | [`12fed0d4...`](https://stellar.expert/explorer/testnet/tx/12fed0d47fa52ba93f52e337dce8a1ec940cc5744cad0cfeaf5c9f86c50c1967) |
| 12 | **LIVE `PqAccount::__check_auth` (Hybrid Ed25519 + ML-DSA-65 → `W...` Deposit)** | `deposit_muxed` | 6313629 | **0.00308 XLM** | [`75b7fb36...`](https://stellar.expert/explorer/testnet/tx/75b7fb3663b958303760207d0b9c3558d79036e3f09f5c8a506fc74342434beb) |

---

## How to Run & Verify (Zero-Key Judge Quickstart)

### 1. Try Live in Browser (Zero Wallet Required — Real Testnet TXs!)
Visit **[https://quantummux.vercel.app](https://quantummux.vercel.app)**:
- **Tab 2 ("Live Browser ML-DSA-65 Lab"):** Generate your own NIST FIPS-204 `ML-DSA-65` keypair right in Chrome, sign your bit-63 Proof-of-Possession, and click **Mint Live `W...` Vault + Drip 1 XLM** → our rate-limited gasless Testnet relayer (with auto-Friendbot refill) finalizes `register_self_pq` + `deposit_muxed(1 XLM)` on Stellar Testnet, then lets you sign and broadcast a real `0.50 XLM` ML-DSA-65 withdrawal with 3 live Stellar Expert links!
- **Tab 3 ("Quantum Breach Simulator"):** Click **Fire Live 3-Vector Attack Now** to fire 3 simultaneous adversarial calls at `soroban-testnet.stellar.org` and inspect real `HostError` responses (`Error(Contract, #21)`, `Error(Crypto, InvalidInput)`, `Error(Contract, #28)`) & live ledger sequence!

### 2. Run All Rust Unit & Adversarial Tests (14/14 PASS)
```bash
cargo test
```

### 3. Independently Audit Live Stellar Testnet State (Zero Secret Keys)
```bash
cd scripts
npm install
node verify-live-testnet.mjs
```

### 4. Build Optimized Protocol 30 WASM Contracts
```bash
rustup target add wasm32v1-none
stellar contract build
```

### 5. Run Web App Locally
```bash
cd web
npm install
npm run dev
```

---

## Security & Audit Hardening Log (v1.0 → v2.3)

QuantumMux underwent **7 adversarial Red-Team audit rounds** prior to release:
1. **Front-Running & Label Spoofing Defense:** Bit-63 derived `sub_id` (`register_self_pq`) + dual-signature managed IDs (`register_managed_sub`), with ML-DSA-65 PoP and admin authorization binding `label_hash`, `sub_id`, `pq_pk`, `network_id`, and `contract_address`.
2. **Per-Token Policy Isolation:** Spend limits keyed by `(sub_id, token)` so XLM, USDC, and RWA limits never collide.
3. **Read-Only `PqAccount::__check_auth` & Hybrid Key-Rotation PoP (v2.3):** Zero storage writes during auth; frozen accounts permit ONLY `self.set_frozen`; `update_keys` enforces domain-separated ML-DSA-65 PoP plus mandatory Ed25519 PoP in `HybridEd25519AndPq` mode.
4. **Monotonic Session Epoch Replay Defense + Rotation Kill (v2.1–v2.3):** Every `authorize_session_pq` increments `session.epoch` and binds it into `build_session_spend_payload`; `rotate_pq_key` automatically revokes active Ed25519 sessions and purges stale recoveries.
5. **Monotonic `RecoveryNonce` Timelock-Reset Defense & Mandatory Key-Rotation PoP (v2.3):** `initiate_recovery_pq` binds and increments `RecoveryNonce(sub_id)` (killing replay-based timelock-reset DoS), enforces `MIN_RECOVERY_TIMELOCK_SECONDS = 60`, and requires Proof-of-Possession on every rotated ML-DSA-65 key (`rotate_admin_pq_key`, `rotate_pq_key`, `initiate_recovery_pq`).
6. **Exact Outbound Custody-Delta Solvency Gate (v2.3):** Both `withdraw_pq` and `spend_session_ed25519` verify `bal_before - bal_after == amount && bal_after >= new_total` on-chain against fee-on-transfer or rebasing tokens.
7. **Relayer & Web Hardening (v2.3):** `/api/testnet/relay-pq` enforces sliding-window per-IP & global rate caps on both mint and withdraw, in-process sequence serialization with `tx_bad_seq` retry, strict hex/uint64/JSON/whitespace validation, Horizon/Friendbot timeouts, and HTTP security headers (`nosniff`, `X-Frame-Options: DENY`, `HSTS`).

## License

MIT
