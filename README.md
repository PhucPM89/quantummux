# QuantumMux v2.2 — Zero-Deploy Post-Quantum Omnibus Vault on Stellar Protocol 30

**One Soroban smart contract. $2^{64}$ virtual CAP-84 `W...` sub-accounts. Native CAP-87 NIST FIPS-204 `ML-DSA-65` security. Amortized Batch PQ Clearing (~206 B/leg). 2-of-3 Post-Quantum Guardian Recovery. Scoped Ed25519 Session Keys with Epoch Replay Defense & 1-TX Quantum Kill Switch.**

Built for **Stellar Hacks: Full Orbit** on **Stellar Protocol 30 ("Bell")** using `soroban-sdk 30.0.0`.

- **Live Interactive Web App (Gasless Testnet Relayer + Live RPC Attack Engine):** [https://quantummux.vercel.app](https://quantummux.vercel.app)
- **`QuantumMux v2.2` Testnet Contract (47 fns):** [`CCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QOZTV`](https://stellar.expert/explorer/testnet/contract/CCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QOZTV)
- **`PqAccount` Testnet Contract (`HybridEd25519AndPq`):** [`CBXOWUIXPKOCZ5ZLX7WAEOAU34K65XUIRD3GXNFGIQ4VATQH6TGVAGAU`](https://stellar.expert/explorer/testnet/contract/CBXOWUIXPKOCZ5ZLX7WAEOAU34K65XUIRD3GXNFGIQ4VATQH6TGVAGAU)
- **Live On-Chain `PqAccount::__check_auth` TX (Hybrid Ed25519 + ML-DSA-65 → CAP-84 `W...`):** [`4259c565...`](https://stellar.expert/explorer/testnet/tx/4259c5657666d93f89e807cbad6d36e84f231bba5e007c09ab5ee41a2f05cbd7) (fee: **0.00308 XLM**)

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

**QuantumMux v2.2 solves all three natively on Stellar Protocol 30:**
- **CAP-84 Muxed Contract Addresses (`W...`, SEP-23 version byte `0xb0`):** One deployed `QuantumMux` contract routes deposits and internal zero-rent clearing across up to $2^{64}$ virtual sub-accounts — cleanly partitioned at **bit 63**:
  - `[1 .. 2^63 - 1]`: Managed institutional sub-accounts (dual ML-DSA-65 admin + owner Proof-of-Possession).
  - `[2^63 .. 2^64 - 1]`: Permissionless front-run-proof self-derived PQ sub-accounts (`sha256(pq_pk)[0..8] | (1 << 63)` with label-bound Proof-of-Possession).
- **CAP-87 Native NIST FIPS-204 `ML-DSA-65` (`env.crypto().ml_dsa_65_verify`):** Verifies 3,309-byte lattice-based signatures (`1,952 B` public keys) natively inside the Stellar Core host with context `"QuantumMux:v1"` — measured live on Testnet at just **0.00303 XLM** resource fee!
- **Amortized Batch PQ Clearing (`batch_transfer_internal_pq`):** Settles up to **16 virtual `W...` sub-account transfers** under ONE single `3,309-byte` ML-DSA-65 signature — compressing post-quantum signature overhead down to **~206 bytes/recipient**!
- **M-of-N Post-Quantum Guardian Recovery (`set_guardians_pq`, `initiate_recovery_pq`, `cancel_recovery_pq`, `execute_recovery_pq`):** Protects institutional treasuries with timelocked M-of-N ML-DSA-65 guardian approval (compact 32-byte SHA-256 key hashes on-chain, distinct guardian enforcement, owner veto, auto-clearing stale pending recovery on key/guardian rotation, and auto-revoking old Ed25519 sessions on recovery).
- **Scoped Ed25519 Operational Session Keys + Epoch Replay Defense + 1-TX Post-Quantum Kill Switch:** Master `ML-DSA-65` delegates a single-token, amount-capped, time-bounded Ed25519 key with a monotonic `session.epoch` (eliminating cross-session replay even if the same Ed25519 key is later re-authorized), and burns a compromised key permanently in **1 TX (`0.00217 XLM`)**.
- **Reusable `PqAccount` (`CustomAccountInterface::__check_auth`):** Standalone `9,244-byte` Protocol 30 smart account proven live on Stellar Testnet via `sorobanCredentialsAddressV2` executing a Hybrid Ed25519 + ML-DSA-65 authorized CAP-84 `W...` deposit for just **0.00308 XLM**!
- **Hard On-Chain Solvency Invariant:** `live_balance >= total_accounted` is enforced on every deposit, withdrawal, batch clearing, and out-of-band direct `W...` SAC deposit attribution (`credit_direct_muxed_deposit`).

---

## Live Stellar Testnet Deployment (Protocol 30 — 12/12 Verified TXs)

| Component | Contract ID / Address | Details |
| :--- | :--- | :--- |
| **`QuantumMux v2.2` Vault** | [`CCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QOZTV`](https://stellar.expert/explorer/testnet/contract/CCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QOZTV) | `51,932 B` optimized WASM · 47 exported functions |
| **`PqAccount` Smart Account** | [`CBXOWUIXPKOCZ5ZLX7WAEOAU34K65XUIRD3GXNFGIQ4VATQH6TGVAGAU`](https://stellar.expert/explorer/testnet/contract/CBXOWUIXPKOCZ5ZLX7WAEOAU34K65XUIRD3GXNFGIQ4VATQH6TGVAGAU) | `10,067 B` optimized WASM · `HybridEd25519AndPq` |
| **Native XLM SAC (Testnet)** | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` | Real CAP-84 `W...` deposits & payouts |
| **Sub-Account `#1001` Treasury** | `WCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QOAAAAAAAAAAD5F3EM` | Managed · **77.00 XLM** · 2-of-3 PQ Guardians (3600s) |
| **Sub-Account `#1002` Market Desk** | `WCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QOAAAAAAAAAAD5IKXM` | Managed · **40.00 XLM** |
| **Alice Sovereign PQ (`#18217555767115567189`)** | `WCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QP7GRYJZQ5SWQKUUEA` | Bit-63 Self-Derived · **15.00 XLM** |

### Verified Live Stellar Testnet Transactions (12/12 Finalized)

| # | Operation | Method | Ledger | Resource Fee | TX Explorer |
| :-: | :--- | :--- | :-: | :-: | :--- |
| 1 | Register Managed `#1001` (Dual ML-DSA-65) | `register_managed_sub` | 6282465 | 0.12302 XLM | [`abbd75ea...`](https://stellar.expert/explorer/testnet/tx/abbd75ea700e8506a2ee1a136a788dcb9c48a36a774d6c51c88e25a71eadb27d) |
| 2 | Register Managed `#1002` (Dual ML-DSA-65) | `register_managed_sub` | 6282467 | 0.12239 XLM | [`ded3e5fb...`](https://stellar.expert/explorer/testnet/tx/ded3e5fb284e0dd41f6ecc7d73dad88afc8fd2672109e645da81d066c6414639) |
| 3 | Permissionless Bit-63 Self Registration | `register_self_pq` | 6282469 | 0.12191 XLM | [`78d80ca1...`](https://stellar.expert/explorer/testnet/tx/78d80ca189d5803d5d80165986461b64629063ee14cc0d7654a017c12e2d8b0e) |
| 4 | CAP-84 `W...` Deposit 150 XLM → `#1001` | `deposit_muxed` | 6282470 | 0.06740 XLM | [`02a7ab42...`](https://stellar.expert/explorer/testnet/tx/02a7ab42c8bf2152b20e0b8cdbc740e2811dfa9d38f9a2bba86f822690582360) |
| 5 | **Amortized Batch PQ Clearing (1 Sig → 2 `W...` Accounts)** | `batch_transfer_internal_pq` | 6282471 | 0.03559 XLM | [`3781fdba...`](https://stellar.expert/explorer/testnet/tx/3781fdba92ee11c3e518f44c4bbe6dd5f55ee175aa1fd522575a8b640b5a9679) |
| 6 | **CAP-87 Native ML-DSA-65 Withdrawal 20 XLM** | `withdraw_pq` | 6282472 | **0.00303 XLM** | [`f3430ce0...`](https://stellar.expert/explorer/testnet/tx/f3430ce0fb95b6b9aaa4553d8ecc14cc7f2c69af24f2df861aa9e6e024a89ecf) |
| 7 | **Configure 2-of-3 PQ Guardians (3600s Timelock)** | `set_guardians_pq` | 6282473 | 0.01976 XLM | [`daa243de...`](https://stellar.expert/explorer/testnet/tx/daa243de75de96409abfb63674b6a53bc416b3de77b195cfed6fc7a36d716726) |
| 8 | Master ML-DSA-65 Authorizes Ed25519 Session (Epoch 1) | `authorize_session_pq` | 6282474 | 0.02562 XLM | [`c2aef10d...`](https://stellar.expert/explorer/testnet/tx/c2aef10dc193670a2f1fcf76e97d52bf30e6d422e33c570a466d1efc89922f3d) |
| 9 | **Scoped Ed25519 Session Spend 3 XLM** | `spend_session_ed25519` | 6282475 | **0.00242 XLM** | [`c1956d5f...`](https://stellar.expert/explorer/testnet/tx/c1956d5f38a400653100cd625a7f92f9df9ce2dd9372ec299d6e81dc81782599) |
| 10 | **1-TX Master ML-DSA-65 Kill Switch** | `revoke_session_pq` | 6282477 | **0.00217 XLM** | [`5d5a717b...`](https://stellar.expert/explorer/testnet/tx/5d5a717bb13b15b21fc15c2158cf09bb50e0bba78c102b551e4749dd5f5f30f9) |
| 11 | Fund `PqAccount` Smart Account (5 XLM) | `transfer` | 6282479 | 0.05036 XLM | [`b5f323a8...`](https://stellar.expert/explorer/testnet/tx/b5f323a8e9559febba3c6ad7820f7c7ce0301f028a4a822098e91ecc210eec73) |
| 12 | **LIVE `PqAccount::__check_auth` (Hybrid Ed25519 + ML-DSA-65 → `W...` Deposit)** | `deposit_muxed` | 6282480 | **0.00308 XLM** | [`4259c565...`](https://stellar.expert/explorer/testnet/tx/4259c5657666d93f89e807cbad6d36e84f231bba5e007c09ab5ee41a2f05cbd7) |

---

## How to Run & Verify (Zero-Key Judge Quickstart)

### 1. Try Live in Browser (Zero Wallet Required — Real Testnet TXs!)
Visit **[https://quantummux.vercel.app](https://quantummux.vercel.app)**:
- **Tab 2 ("Live Browser ML-DSA-65 Lab"):** Generate your own NIST FIPS-204 `ML-DSA-65` keypair right in Chrome, sign your bit-63 Proof-of-Possession, and click **Mint Live `W...` Vault + Drip 1 XLM** → our rate-limited gasless Testnet relayer (with auto-Friendbot refill) finalizes `register_self_pq` + `deposit_muxed(1 XLM)` on Stellar Testnet, then lets you sign and broadcast a real `0.50 XLM` ML-DSA-65 withdrawal with 3 live Stellar Expert links!
- **Tab 3 ("Quantum Breach Simulator"):** Click **Fire Live 3-Vector Attack Now** to fire 3 simultaneous adversarial calls at `soroban-testnet.stellar.org` and inspect real `HostError` responses (`Error(Contract, #21)`, `Error(Crypto, InvalidInput)`, `Error(Contract, #28)`) & live ledger sequence!

### 2. Run All Rust Unit & Adversarial Tests (10/10 PASS)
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

## Security & Audit Hardening Log (v1.0 → v2.1)

QuantumMux underwent 3 adversarial audit rounds prior to release:
1. **Front-Running & Label Spoofing Defense:** Bit-63 derived `sub_id` (`register_self_pq`) + dual-signature managed IDs (`register_managed_sub`), with ML-DSA-65 PoP binding `label`, `sub_id`, `pq_pk`, `network_id`, and `contract_address`.
2. **Per-Token Policy Isolation:** Spend limits keyed by `(sub_id, token)` so XLM, USDC, and RWA limits never collide.
3. **Read-Only `PqAccount::__check_auth` & Hardened Freeze Gate:** Zero storage writes during auth; frozen accounts permit ONLY `self.set_frozen`.
4. **Monotonic Session Epoch Replay Defense (v2.1):** Every `authorize_session_pq` increments `session.epoch` and binds it into `build_session_spend_payload`, making cross-session replay impossible even if the exact same Ed25519 key is later re-authorized.
5. **Stale Recovery Auto-Invalidation (v2.1):** Both `rotate_pq_key` and `set_guardians_pq` automatically purge any pending `Recovery(sub_id)` request.
6. **Relayer Resilience (v2.1):** `/api/testnet/relay-pq` enforces sliding-window per-IP & global rate caps plus automatic Stellar Testnet Friendbot refill if balance dips below 50 XLM.

## License

MIT
