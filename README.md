# QuantumMux v2.0 — Zero-Deploy Post-Quantum Omnibus Vault on Stellar Protocol 30

**One Soroban smart contract. $2^{64}$ virtual CAP-84 `W...` sub-accounts. Native CAP-87 NIST FIPS-204 `ML-DSA-65` security. Amortized Batch PQ Clearing (~206 B/leg). 2-of-3 Post-Quantum Guardian Recovery. Scoped Ed25519 Session Keys with a 1-TX Quantum Kill Switch.**

Built for **Stellar Hacks: Full Orbit** on **Stellar Protocol 30 ("Bell")** using `soroban-sdk 30.0.0`.

- **Live Interactive Web App (with Gasless Testnet Relayer & Live RPC Attack Engine):** [https://quantummux.vercel.app](https://quantummux.vercel.app)
- **`QuantumMux v2.0` Testnet Contract (44 fns):** [`CDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGUPDG`](https://stellar.expert/explorer/testnet/contract/CDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGUPDG)
- **`PqAccount` Testnet Contract (`HybridEd25519AndPq`):** [`CAKGXUQ5JOUIKHYAFWUVL374J6KPTZC6ATBWTJZNHJAYNXYERX2ZPSIQ`](https://stellar.expert/explorer/testnet/contract/CAKGXUQ5JOUIKHYAFWUVL374J6KPTZC6ATBWTJZNHJAYNXYERX2ZPSIQ)
- **Live On-Chain `PqAccount::__check_auth` TX (Hybrid Ed25519 + ML-DSA-65 → CAP-84 `W...`):** [`db89c045...`](https://stellar.expert/explorer/testnet/tx/db89c045d8732aac3dc8c611fb299a35c3d6d74f9b373b9f9668e25bdf3575d6) (fee: **0.00308 XLM**)

---

## Why QuantumMux?

Institutions, custodians, exchanges, and wallets migrating to post-quantum security face three hard barriers on-chain:
1. **Deployment & State Rent Explosion:** Deploying a separate smart-account contract per user doesn't scale to millions of sub-accounts.
2. **All-or-Nothing Cryptography & Signature Overhead:** Classic Ed25519 accounts are 100% drained if Shor's algorithm extracts the private key, while raw NIST FIPS-204 ML-DSA-65 signatures are `3,309 bytes` each.
3. **Single-Key Institutional Loss Risk:** Losing a single post-quantum master key would permanently lock treasury assets without quantum-safe social/guardian recovery.

**QuantumMux v2.0 solves all three natively on Stellar Protocol 30:**
- **CAP-84 Muxed Contract Addresses (`W...`, SEP-23 version byte `0xb0`):** One deployed `QuantumMux` contract routes deposits and internal zero-rent clearing across up to $2^{64}$ virtual sub-accounts — cleanly partitioned at **bit 63**:
  - `[1 .. 2^63 - 1]`: Managed institutional sub-accounts (dual ML-DSA-65 admin + owner Proof-of-Possession).
  - `[2^63 .. 2^64 - 1]`: Permissionless front-run-proof self-derived PQ sub-accounts (`sha256(pq_pk)[0..8] | (1 << 63)` with label-bound Proof-of-Possession).
- **CAP-87 Native NIST FIPS-204 `ML-DSA-65` (`env.crypto().ml_dsa_65_verify`):** Verifies 3,309-byte lattice-based signatures (`1,952 B` public keys) natively inside the Stellar Core host with context `"QuantumMux:v1"` — measured live on Testnet at just **0.00303 XLM** resource fee!
- **Amortized Batch PQ Clearing (`batch_transfer_internal_pq`):** Settles up to **16 virtual `W...` sub-account transfers** under ONE single `3,309-byte` ML-DSA-65 signature — compressing post-quantum signature overhead down to **~206 bytes/recipient**!
- **M-of-N Post-Quantum Guardian Recovery (`set_guardians_pq`, `initiate_recovery_pq`, `cancel_recovery_pq`, `execute_recovery_pq`):** Protects institutional treasuries with timelocked M-of-N ML-DSA-65 guardian approval (storing compact 32-byte SHA-256 key hashes on-chain, enforcing distinct guardians, owner veto before timelock, and auto-revoking old Ed25519 sessions on recovery).
- **Scoped Ed25519 Operational Session Keys + 1-TX Post-Quantum Kill Switch:** Master `ML-DSA-65` delegates a single-token, amount-capped, time-bounded Ed25519 key for high-frequency operations, and burns a compromised Ed25519 key permanently in **1 TX (`0.00217 XLM`)**.
- **Reusable `PqAccount` (`CustomAccountInterface::__check_auth`):** Standalone `9,244-byte` Protocol 30 smart account proven live on Stellar Testnet via `sorobanCredentialsAddressV2` executing a Hybrid Ed25519 + ML-DSA-65 authorized CAP-84 `W...` deposit for just **0.00308 XLM**!
- **Hard On-Chain Solvency Invariant:** `live_balance >= total_accounted` is enforced on every deposit, withdrawal, batch clearing, and out-of-band direct `W...` SAC deposit attribution (`credit_direct_muxed_deposit`).

---

## Live Stellar Testnet Deployment (Protocol 30 — 12/12 Verified TXs)

| Component | Contract ID / Address | Details |
| :--- | :--- | :--- |
| **`QuantumMux v2.0` Vault** | [`CDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGUPDG`](https://stellar.expert/explorer/testnet/contract/CDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGUPDG) | `49,610 B` optimized WASM · 44 exported functions |
| **`PqAccount` Smart Account** | [`CAKGXUQ5JOUIKHYAFWUVL374J6KPTZC6ATBWTJZNHJAYNXYERX2ZPSIQ`](https://stellar.expert/explorer/testnet/contract/CAKGXUQ5JOUIKHYAFWUVL374J6KPTZC6ATBWTJZNHJAYNXYERX2ZPSIQ) | `9,244 B` optimized WASM · `HybridEd25519AndPq` |
| **Native XLM SAC (Testnet)** | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` | Real CAP-84 `W...` deposits & payouts |
| **Sub-Account `#1001` Treasury** | `WDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGUAAAAAAAAAAD5FXKU` | Managed · **77.00 XLM** · 2-of-3 PQ Guardians (3600s) |
| **Sub-Account `#1002` Market Desk** | `WDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGUAAAAAAAAAAD5IGZU` | Managed · **40.00 XLM** |
| **Alice Sovereign PQ (`#15101458165921736460`)** | `WDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGVUMTFAYOEL7HBR2BS` | Bit-63 Self-Derived · **15.00 XLM** |

### Verified Live Stellar Testnet Transactions (12/12 Finalized)

| # | Operation | Method | Ledger | Resource Fee | TX Explorer |
| :-: | :--- | :--- | :-: | :-: | :--- |
| 1 | Register Managed `#1001` (Dual ML-DSA-65) | `register_managed_sub` | 6282195 | 0.12229 XLM | [`a73e3b0c...`](https://stellar.expert/explorer/testnet/tx/a73e3b0c55382878958180f49de1a504c57fa6ade7ee19fea9fbc04783c2d33f) |
| 2 | Register Managed `#1002` (Dual ML-DSA-65) | `register_managed_sub` | 6282197 | 0.12167 XLM | [`d6c8e02a...`](https://stellar.expert/explorer/testnet/tx/d6c8e02ab38cd3e115031b9d66a2c896f53d78da1c70ca8ea0d59e24ded2edf4) |
| 3 | Permissionless Bit-63 Self Registration | `register_self_pq` | 6282199 | 0.12119 XLM | [`5869124a...`](https://stellar.expert/explorer/testnet/tx/5869124a9aadae5f9c25cb3038547d4acec8142a3760ff8fb4009051df2d8f19) |
| 4 | CAP-84 `W...` Deposit 150 XLM → `#1001` | `deposit_muxed` | 6282200 | 0.06700 XLM | [`85eedc59...`](https://stellar.expert/explorer/testnet/tx/85eedc590ee7751a1e31400644caa74bbd6d55aab03b62bad0340c071bf9bee0) |
| 5 | **Amortized Batch PQ Clearing (1 Sig → 2 `W...` Accounts)** | `batch_transfer_internal_pq` | 6282201 | 0.03539 XLM | [`7c59a18e...`](https://stellar.expert/explorer/testnet/tx/7c59a18ef5290e8c83f7721ad64bb46347a5d73b4b36a78302dd8aabc5e9b03c) |
| 6 | **CAP-87 Native ML-DSA-65 Withdrawal 20 XLM** | `withdraw_pq` | 6282202 | **0.00303 XLM** | [`63d0a887...`](https://stellar.expert/explorer/testnet/tx/63d0a8873b19d8fc147b5d5b62f45f1949f1e3a0563fde2cb3b2ce2139c1d1d6) |
| 7 | **Configure 2-of-3 PQ Guardians (3600s Timelock)** | `set_guardians_pq` | 6282203 | 0.01951 XLM | [`a249627f...`](https://stellar.expert/explorer/testnet/tx/a249627f09e2223b19e69510f69ac192ae8a215010a570e00268ff3a06d46b15) |
| 8 | Master ML-DSA-65 Authorizes Ed25519 Session | `authorize_session_pq` | 6282204 | 0.02404 XLM | [`25fd3d14...`](https://stellar.expert/explorer/testnet/tx/25fd3d143a8424b6cafafaaafb200029a52ae0fe2b4e37024dcd796467a20962) |
| 9 | **Scoped Ed25519 Session Spend 3 XLM** | `spend_session_ed25519` | 6282206 | **0.00242 XLM** | [`6baffafa...`](https://stellar.expert/explorer/testnet/tx/6baffafab8f106b1b26a1c0aa06b64df8212a33b2f206376f5c0c0e1380d4d44) |
| 10 | **1-TX Master ML-DSA-65 Kill Switch** | `revoke_session_pq` | 6282208 | **0.00217 XLM** | [`eff84e3e...`](https://stellar.expert/explorer/testnet/tx/eff84e3e6fa335d97bb0176da4cdbb2d29a7cfa962787bdf1fda5cab53d856de) |
| 11 | Fund `PqAccount` Smart Account (5 XLM) | `transfer` | 6282210 | 0.05006 XLM | [`aa1d0e20...`](https://stellar.expert/explorer/testnet/tx/aa1d0e20ed84097056c1432467f6c39cc87f0972fa73793f1e17b8aff56386bf) |
| 12 | **LIVE `PqAccount::__check_auth` (Hybrid Ed25519 + ML-DSA-65 → `W...` Deposit)** | `deposit_muxed` | 6282211 | **0.00308 XLM** | [`db89c045...`](https://stellar.expert/explorer/testnet/tx/db89c045d8732aac3dc8c611fb299a35c3d6d74f9b373b9f9668e25bdf3575d6) |

---

## How to Run & Verify (Zero-Key Judge Quickstart)

### 1. Try Live in Browser (Zero Wallet Required — Real Testnet TXs!)
Visit **[https://quantummux.vercel.app](https://quantummux.vercel.app)**:
- **Tab 2 ("Live Browser ML-DSA-65 Lab"):** Generate your own NIST FIPS-204 `ML-DSA-65` keypair right in Chrome, sign your bit-63 Proof-of-Possession, and click **Mint Live `W...` Vault + Drip 1 XLM** → our gasless Testnet relayer finalizes `register_self_pq` + `deposit_muxed(1 XLM)` on Stellar Testnet, then lets you sign and broadcast a real `0.50 XLM` ML-DSA-65 withdrawal with 3 live Stellar Expert links!
- **Tab 3 ("Quantum Breach Simulator"):** Click **Fire Live 3-Vector Attack Now** to fire 3 simultaneous adversarial calls at `soroban-testnet.stellar.org` and inspect real `HostError` responses (`Error(Contract, #21)`, `Error(Crypto, InvalidInput)`, `Error(Contract, #28)`) & live ledger sequence!

### 2. Run All Rust Unit & Adversarial Tests (8/8 PASS)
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

## Repository Structure

```text
├── contracts/
│   ├── quantum_mux/          # Protocol 30 CAP-84 W... + CAP-87 ML-DSA-65 Vault (44 fns)
│   └── pq_account/           # Reusable CAP-87 CustomAccountInterface (__check_auth)
├── deployments/
│   └── testnet.json          # Full verifiable Stellar Testnet v2.0 manifest (12 TXs)
├── scripts/
│   ├── deploy-and-live-demo.mjs   # End-to-end Testnet deployment & 12-TX + 3-breach proof runner
│   └── verify-live-testnet.mjs    # Zero-key independent public auditor against Testnet RPC
├── web/                      # Live Next.js 15 App (Gasless Relayer, Live Attack Engine, W... Codec)
├── AGENTS.md                 # AI-agent architecture & Protocol 30 engineering guide
└── README.md
```

## License

MIT
