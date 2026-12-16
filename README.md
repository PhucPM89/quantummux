# QuantumMux — Zero-Deploy Post-Quantum Omnibus Vault on Stellar Protocol 30

**One Soroban smart contract. $2^{64}$ virtual CAP-84 `W...` sub-accounts. Native CAP-87 NIST FIPS-204 `ML-DSA-65` security. Scoped Ed25519 session keys with a 1-TX post-quantum kill switch.**

Built for **Stellar Hacks: Full Orbit** on **Stellar Protocol 30 ("Bell")** using `soroban-sdk 30.0.0`.

- **Live Web App:** [https://quantummux.vercel.app](https://quantummux.vercel.app)
- **`QuantumMux` Testnet Contract:** [`CCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JFY3I`](https://stellar.expert/explorer/testnet/contract/CCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JFY3I)
- **`PqAccount` Testnet Contract:** [`CCSEC3HOPQ3PFSMZUXWADZRV4AJMY62H3OGLDFP22NHM2UH5V675AOD4`](https://stellar.expert/explorer/testnet/contract/CCSEC3HOPQ3PFSMZUXWADZRV4AJMY62H3OGLDFP22NHM2UH5V675AOD4)

---

## Why QuantumMux?

Institutions, custodians, exchanges, and wallets migrating to post-quantum security face two hard problems on-chain:
1. **Deployment & State Rent Explosion:** Deploying a separate smart-account contract per user doesn't scale to millions of sub-accounts.
2. **All-or-Nothing Cryptography:** Classic Ed25519 accounts are 100% drained if Shor's algorithm extracts the private key; pure post-quantum signatures everywhere add friction for high-frequency operational flows.

**QuantumMux fuses both flagship Protocol 30 upgrades into a single institutional architecture:**
- **CAP-84 Muxed Contract Addresses (`W...`, SEP-23 version byte `0xb0`):** One deployed `QuantumMux` contract routes deposits and internal zero-rent clearing across up to $2^{64}$ virtual sub-accounts — cleanly partitioned at **bit 63**:
  - `[1 .. 2^63 - 1]`: Managed institutional sub-accounts (dual ML-DSA-65 admin + owner Proof-of-Possession).
  - `[2^63 .. 2^64 - 1]`: Permissionless front-run-proof self-derived PQ sub-accounts (`sha256(pq_pk)[0..8] | (1 << 63)` with label-bound Proof-of-Possession).
- **CAP-87 Native NIST FIPS-204 `ML-DSA-65` (`env.crypto().ml_dsa_65_verify`):** Verifies 3,309-byte lattice-based signatures (`1,952 B` public keys) natively inside the Stellar Core host with context `"QuantumMux:v1"` — measured live on Testnet at just **0.0030 XLM** resource fee!
- **Scoped Ed25519 Operational Session Keys + 1-TX Post-Quantum Kill Switch:** A sub-account's Master `ML-DSA-65` key delegates a tightly bounded Ed25519 session key (strictly capped by single token, `max_per_tx`, `max_total`, `expires_at`, and per-token daily policy). Even if a quantum attacker breaks the Ed25519 key, they cannot exceed the micro-cap, cannot touch other tokens, cannot forge Master `ML-DSA-65`, and are permanently burned by a single `revoke_session_pq` TX (**0.00217 XLM**).
- **Reusable `PqAccount` (`CustomAccountInterface::__check_auth`):** A standalone `9,244-byte` Protocol 30 smart account supporting `PqOnly` and `HybridEd25519AndPq` modes with strictly read-only `__check_auth` (zero Soroban footprint lock contention) and hardened freeze gates.
- **Hard On-Chain Solvency Invariant:** `live_balance >= total_accounted` is enforced on every deposit, withdrawal, and out-of-band direct `W...` SAC deposit attribution (`credit_direct_muxed_deposit`), rejecting fee-on-transfer/rebasing delta mismatches.

---

## Live Stellar Testnet Deployment (Protocol 30)

| Component | Contract ID / Address | Details |
| :--- | :--- | :--- |
| **`QuantumMux` Omnibus Vault** | [`CCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JFY3I`](https://stellar.expert/explorer/testnet/contract/CCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JFY3I) | `37,286 B` optimized WASM · 33 exported functions |
| **`PqAccount` Smart Account** | [`CCSEC3HOPQ3PFSMZUXWADZRV4AJMY62H3OGLDFP22NHM2UH5V675AOD4`](https://stellar.expert/explorer/testnet/contract/CCSEC3HOPQ3PFSMZUXWADZRV4AJMY62H3OGLDFP22NHM2UH5V675AOD4) | `9,244 B` optimized WASM · `HybridEd25519AndPq` |
| **Native XLM SAC (Testnet)** | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` | Real CAP-84 `W...` deposits & payouts |
| **Sub-Account `#1001` Treasury** | `WCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JEAAAAAAAAAAD5H4P6` | Managed · Live balance: **87.00 XLM** |
| **Sub-Account `#1002` Market Desk** | `WCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JEAAAAAAAAAAD5KN46` | Managed · Live balance: **40.00 XLM** |
| **Alice Sovereign PQ (`#10426879742424007451`)** | `WCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JFEFTW7Q3VZSDDPY74` | Self-Derived Bit-63 Namespace |

### Verified Live Stellar Testnet Transactions (9/9 Finalized)

All 9 transactions below were signed using real `@noble/post-quantum` NIST FIPS-204 `ML-DSA-65` and Ed25519 keys, proving **100% live JS ↔ Stellar Core Protocol 30 CAP-87 interoperability**:

| # | Operation | Method | Ledger | Resource Fee | TX Explorer |
| :-: | :--- | :--- | :-: | :-: | :--- |
| 1 | Register Managed `#1001` (Dual ML-DSA-65) | `register_managed_sub` | 6281520 | 0.12036 XLM | [`6bc582d4...`](https://stellar.expert/explorer/testnet/tx/6bc582d428fada1327bd54ee096aa3a007b27518e7c5d7e8de80999de7525de1) |
| 2 | Register Managed `#1002` (Dual ML-DSA-65) | `register_managed_sub` | 6281522 | 0.11975 XLM | [`a51626f5...`](https://stellar.expert/explorer/testnet/tx/a51626f5c01e01931669a5d8951d6e4503720150b4d25a52b75fda4272989521) |
| 3 | Permissionless Bit-63 Self Registration | `register_self_pq` | 6281525 | 0.11927 XLM | [`75949246...`](https://stellar.expert/explorer/testnet/tx/7594924686d2d78ab0e43a65eb844f0f37b80756d00138ee3697ce212e74a87a) |
| 4 | CAP-84 `W...` Deposit 150 XLM → `#1001` | `deposit_muxed` | 6281526 | 0.06594 XLM | [`e959d5f5...`](https://stellar.expert/explorer/testnet/tx/e959d5f5f8fe491c0a1db4761eb7447ff119c082e0d8e95564972351980d353f) |
| 5 | Zero-Rent Internal PQ Clearing 40 XLM | `transfer_internal_pq` | 6281527 | 0.02648 XLM | [`f99159a5...`](https://stellar.expert/explorer/testnet/tx/f99159a55b3750d2f4ef720b8e85511f87a4e1d16349a4a8e55c2c7659e3439a) |
| 6 | **CAP-87 Native ML-DSA-65 Withdrawal 20 XLM** | `withdraw_pq` | 6281529 | **0.00303 XLM** | [`159c761d...`](https://stellar.expert/explorer/testnet/tx/159c761da7643a5780b0b56d1a1d0ce2d519a3e71b7a6cd63bb5efe0c67a8b4d) |
| 7 | Master ML-DSA-65 Authorizes Ed25519 Session | `authorize_session_pq` | 6281530 | 0.02369 XLM | [`94a6dfc4...`](https://stellar.expert/explorer/testnet/tx/94a6dfc4c5d7fb6cf4959d8c0d19ac10fbaf50bb2b904ee19eed4705d6f1f725) |
| 8 | **Scoped Ed25519 Session Spend 3 XLM** | `spend_session_ed25519` | 6281532 | **0.00242 XLM** | [`f09dceb3...`](https://stellar.expert/explorer/testnet/tx/f09dceb32893005ccf997fc3f91fe52a7c1c377f728d0c18de8520d0abadab14) |
| 9 | **1-TX Master ML-DSA-65 Kill Switch** | `revoke_session_pq` | 6281534 | **0.00217 XLM** | [`a03d9226...`](https://stellar.expert/explorer/testnet/tx/a03d92260df6bcf645b43dabbbd2f523e0f8586dda354f70bd01619bd160cf8b) |

And 3 live Quantum Breach attack simulations verified against `https://soroban-testnet.stellar.org`:
- Stolen Ed25519 tries 50 XLM drain → **REJECTED** (`HostError: Error(Contract, #24)` — `SessionLimitExceeded`)
- 1-bit flipped `3,309 B` ML-DSA-65 signature → **REJECTED** (`HostError: Error(Crypto, InvalidInput)` — native CAP-87 host trap)
- Post-kill-switch 1-stroop spend with stolen Ed25519 → **REJECTED** (`HostError: Error(Contract, #21)` — `SessionRevoked`)

---

## How to Run & Verify (Zero-Key Judge Quickstart)

### 1. Run All Rust Unit & Adversarial Tests (7/7 PASS)
```bash
cargo test
```
Tests execute real NIST FIPS-204 `ML-DSA-65` (`fips204`) and `Ed25519` (`ed25519-dalek`) signatures against `soroban-sdk 30.0.0`, covering:
- Front-run-proof bit-63 self-registration + label-spoof rejection + rogue-key PoP rejection
- Real CAP-84 `MuxedAddress` deposit + CAP-87 withdrawal + replay protection
- 1-bit tampered ML-DSA-65 signature host panic
- Per-token spend limit isolation, admin key rotation, lockdown, and surplus-bounded direct deposit attribution
- Full Quantum Breach scenario (Scoped Ed25519 caps, token isolation, 1-TX ML-DSA-65 kill switch)
- Standalone `PqAccount` `__check_auth` (`PqOnly`, `HybridEd25519AndPq`, hardened freeze gate)

### 2. Independently Audit Live Stellar Testnet State (No Secret Key Required)
```bash
cd scripts
npm install
node verify-live-testnet.mjs
```
Queries `https://soroban-testnet.stellar.org` directly to verify CAP-84 `W...` decoding, on-chain balances (`87 + 40 + 0 = 127 XLM`), solvency invariant (`is_solvent === true`), `#1001` session revocation (`revoked === true`), `PqAccount` state, and all 9 finalized transactions.

### 3. Build Optimized Protocol 30 WASM Contracts
```bash
rustup target add wasm32v1-none
stellar contract build
```

### 4. Run the Live Interactive Web App Locally
```bash
cd web
npm install
npm run dev
# Open http://localhost:3000
```
In **Tab 2 ("Live Browser ML-DSA-65 Lab")**, click **Generate ML-DSA-65 Keypair → Fetch Canonical Payload & Sign In-Browser → Verify Valid ML-DSA-65 Sig on Live Testnet** (or click **Flip 1 Bit & Attack CAP-87 Host**) to execute real NIST FIPS-204 lattice cryptography straight from your browser against Stellar Testnet Protocol 30!

---

## Repository Structure

```text
├── contracts/
│   ├── quantum_mux/          # Protocol 30 CAP-84 W... + CAP-87 ML-DSA-65 Omnibus Vault (33 fns)
│   └── pq_account/           # Reusable CAP-87 CustomAccountInterface (__check_auth) Smart Account
├── deployments/
│   └── testnet.json          # Full verifiable Stellar Testnet manifest (Contract IDs, W..., 9 TXs)
├── scripts/
│   ├── deploy-and-live-demo.mjs   # End-to-end Testnet deployment & 9-TX + 3-breach proof runner
│   └── verify-live-testnet.mjs    # Zero-key independent public auditor against Testnet RPC
├── web/                      # Live Next.js 15 App (Browser ML-DSA-65 Signer, W... Codec, Breach Lab)
├── AGENTS.md                 # AI-agent architecture & Protocol 30 engineering guide
└── README.md
```

---

## Security & Audit Highlights

Before deploying to Testnet, QuantumMux underwent two rigorous security review rounds addressing:
1. **Front-running & Rogue-Key Resistance:** Replaced open ID registration with bit-63 derived `sub_id` (`register_self_pq`) + dual-signature managed IDs (`register_managed_sub`), both requiring ML-DSA-65 Proof-of-Possession binding `label`, `sub_id`, and `pq_pk`.
2. **Per-Token Policy Isolation:** Spend limits are keyed by `(sub_id, token)` so XLM, USDC, and RWA limits never interfere.
3. **Read-Only `__check_auth`:** Removed mutable counters from `PqAccount::__check_auth` to guarantee zero Soroban footprint contention.
4. **Hardened Freeze Gate:** Frozen `PqAccount` permits ONLY `self.set_frozen` (blocking `update_keys` and all external calls).
5. **Checks-Effects-Interactions & Custody Delta Guard:** `deposit_muxed` rejects `from == vault_addr` and checks exact `after - before == amount`; all withdrawals commit state before external SAC `transfer`.
6. **Domain Separation & Replay Defense:** Every signed payload commits to a unique ASCII domain tag (`QMUX:V1:*:`), `network_id`, `current_contract_address`, monotonic `nonce`, and `deadline` with FIPS-204 context `"QuantumMux:v1"`.

## License

MIT
