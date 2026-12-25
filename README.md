# QuantumMux v3.0 — Here Is Our Live Private Key. Try To Steal The Vault.

[![Mainnet SDF Fund Day-0 Exposure](https://quantummux.vercel.app/api/quantum-badge/GDUY7J7A33TQWOSOQGDO776GGLM3UQERL4J3SPT56F6YS4ID7MLDERI4)](https://quantummux.vercel.app)
[![QuantumMux v3.0 PQ Protection](https://quantummux.vercel.app/api/quantum-badge/CCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVJHRJ)](https://quantummux.vercel.app)

![QuantumMux Keynote Poster](docs/quantummux-poster.jpg)

**Self-Defending Post-Quantum Protocol for Stellar Protocol 30 ("Bell"): Live Published-Key Breach Honeypot · Zero-Oracle NUMS Proof-of-Shor Circuit Breaker · Stellar Mainnet Day-0 `G...` Exposure X-Ray · `1,024×` Grover-Safe PQ Merkle Clearing (`3.23 B/recipient`) · `2⁶⁴` CAP-84 `W...` Omnibus Vault · Open-Source Watchtower Daemon.**

Built natively on **Stellar Protocol 30 ("Bell")** (`soroban-sdk 30.0.0`, `stellar-cli 30.1.0`, `@stellar/stellar-sdk`).

- **Live Interactive Web App (Zero Wallet Required — Real Mainnet X-Ray + Live Testnet Honeypot & Merkle Claimer):** [https://quantummux.vercel.app](https://quantummux.vercel.app)
- **Live 1080p Demo Video (YouTube):** [https://youtu.be/11OKNhNHQyU](https://youtu.be/11OKNhNHQyU)
- **DoraHacks BUIDL (`#55005`):** [https://dorahacks.io/build/55005](https://dorahacks.io/build/55005)
- **`QuantumMux v3.0` Testnet Contract (`69,592 B`, 63 exported fns):** [`CCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVJHRJ`](https://stellar.expert/explorer/testnet/contract/CCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVJHRJ)
- **`PqAccount` Smart Account (`10,362 B`, `HybridEd25519AndPq`):** [`CCDE423F3WUQYKETYMQY72XM6PJRJMQE244C75STOHWNVJNWWKJ2ORMY`](https://stellar.expert/explorer/testnet/contract/CCDE423F3WUQYKETYMQY72XM6PJRJMQE244C75STOHWNVJNWWKJ2ORMY)
- **Zero-Backdoor NUMS Proof-of-Shor Canary (`10.00 XLM` live bounty):** `GB5HTO2W3ZKLV5GMVY7DIHFWWZN3IQDSFV7SGWKZFWBLYQVNRVVHKLHR` ([Bounty TX `0ef55a55...`](https://stellar.expert/explorer/testnet/tx/0ef55a55ea784d6b89ea9a9eecd0390a7c804e3010cb8dea622ec82ab4996e13))
- **Live Published-Key Honeypot Trap TX (`#9999` auto-kills hot session, 0 stroops stolen):** [`29188888...`](https://stellar.expert/explorer/testnet/tx/29188888443ca40d238d89e3633c62c309c34211eb65535e20bf7151423f9782)
- **1,024-Recipient Grover-Safe PQ Merkle Batch Commit (`1` ML-DSA-65 sig = `3.23 B/recipient`):** [`03e61173...`](https://stellar.expert/explorer/testnet/tx/03e61173a99a761477c3eaca527fdd50b4fdec4c4a19d0f7869770a02c2fd0b3)
- **Hash-Only Leaf `#0` Claim (`0` ML-DSA-65 sigs · `320 B` SHA-256 proof to zero-reserve `W...`):** [`43b15f05...`](https://stellar.expert/explorer/testnet/tx/43b15f0584f6a9516719ee2f75fe0dc82f0c8cec74373aa5351808918931f6a8)
- **Live `PqAccount::__check_auth` (Hybrid Ed25519 + ML-DSA-65 → CAP-84 `W...`):** [`f255f72d...`](https://stellar.expert/explorer/testnet/tx/f255f72dd874b364739f5b5592bec26023b10e29fdef79cc2b05e1a3ca1e4242)

---

## Why QuantumMux v3.0 Exists (3 First-Principles Mathematical Facts)

1. **Every Stellar `G...` Address Is Born Quantum-Exposed (Day 0):**
   Unlike Bitcoin (`P2PKH` hash) or Ethereum (`Keccak-256` hash), Stellar SEP-23 `G...` addresses encode the **raw 32-byte Ed25519 public key directly**. Even cold treasuries that have never signed a single transaction — including **4.04 billion XLM in SDF's own Mainnet Enterprise Fund** — expose their raw Ed25519 public keys in plain sight today.
2. **Real Hacks Happen TODAY (Leaked Hot Keys), Not Just in 2035:**
   Pure cold ML-DSA-65 vaults freeze operational speed to 0 TPS, while classic Ed25519 hot wallets lose 100% in 5 seconds when a server secret leaks. QuantumMux v3.0 combines **capped Ed25519 hot sessions**, **Active Breach Honeypot Tripwires** (planted decoy keys that trap thieves on-chain and auto-kill live hot sessions), and a **Zero-Oracle Nothing-Up-My-Sleeve (NUMS) Proof-of-Shor Global Circuit Breaker** whose private key no human knows (`8 * hash_to_curve("QuantumMux:NUMS:ProofOfShorCanary:StellarProtocol30:v1" || 3)`).
3. **Breaking the `3,309-Byte` NIST ML-DSA-65 Bandwidth Wall (`1,024×` Compression):**
   Paying 1,024 recipients individually with NIST ML-DSA-65 requires `3.39 MB` of signatures (`3,309 B × 1,024`). QuantumMux v3.0 commits a domain-separated (`0x00` / `0x01`) SHA-256 Merkle root under **ONE single ML-DSA-65 signature (`3.23 B/recipient`)** — each zero-reserve CAP-84 `W...` recipient claims permissionlessly using a pure **128-bit Grover post-quantum secure SHA-256 proof (`320 B`)** protected by a bit-packed `u128` anti-double-claim bitmap (`128` claims per storage slot).

---

## Independent Zero-Key Verification (Run in 30 Seconds)

```bash
git clone https://github.com/PhucPM89/quantummux.git
cd quantummux

# 1. All 19 Rust unit & adversarial security tests (0 warnings)
cargo test

# 2. Independently verify zero backdoor on Curve25519 NUMS Q-Day Canary
cd scripts && npm install && node verify-nums-canary.mjs

# 3. Independently audit live Stellar Protocol 30 Testnet contract (0 keys, 0 drift)
node verify-live-testnet.mjs

# 4. Run the open-source Zero-Key Watchtower Daemon
cd ../watchtower && npm install && node quantummux-watchtower.mjs --once
```

---

## Honest Boundaries

- **Mainnet Read / Testnet Write:** The **Mainnet Day-0 `G...` Exposure X-Ray** and **Live SVG Badge API (`/api/quantum-badge/[address]`)** query **Stellar Public Mainnet** live today (`horizon.stellar.org` + `mainnet.sorobanrpc.com`). `QuantumMux v3.0` and `PqAccount` are deployed on **Stellar Protocol 30 Testnet** so any judge can attack the published-key Honeypot `#9999`, claim any leaf `#1..#1023` of the 1,024-recipient Merkle batch, or mint a fresh `ML-DSA-65` vault at zero Mainnet XLM cost.
- **Protocol 30 L1 Fee-Payer Envelope:** Stellar Core Protocol 30 natively verifies `ML-DSA-65` inside Soroban contract execution (`CAP-87`) while outer L1 transaction envelopes still require an Ed25519 fee-payer; QuantumMux enforces post-quantum authorization at the custody & `__check_auth` layer so a compromised fee-payer can never move funds.

## License

MIT


## v4.0 Dual-Curve Trustless NUMS Proof-of-Shor Canary (Ed25519 + NIST P-256)
- **QuantumMux v4.0 Contract**: `CCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVJHRJ` (77,993 B optimized WASM)
- **PqAccount v4.0 Contract**: `CCDE423F3WUQYKETYMQY72XM6PJRJMQE244C75STOHWNVJNWWKJ2ORMY` (21,812 B optimized WASM, `mode = PasskeyWithPqQDayAutoUpgrade`, bind TX `419b5cca67d0a6864aef0d1c54935aa1a91f9e9375de3e04e723c471daea0a39`, Ledger `#6436138`)
- **Dual-Curve NUMS P-256 Canary**: `046154837901529189f414371d0d7935e09c53b8d3566928a1f9dde9d5ac9d9e6f694c273d99afd870e616ead06dc4230ca1556e10e3e3588a3e3132fbe37f79d4` (Seed: `QuantumMux:NUMS:secp256r1:ShorCanary:v4:1`)
- **Workspace Tests**: 24/24 PASS (`19` `quantum_mux` + `5` `pq_account`) | Solvency: 162.99/162.99 XLM (0 stroops drift)


## v5.0 3-Layer Minicrypt Defense-in-Depth (`contracts/minicrypt_ark` ? Pure SHA-256 RFC-8391 WOTS+ & Grover-Safe Seed Ark)
- **Contract ID**: `CBN7RMRLQOTW5ZS2TFRWTUQQSOW25RR4G4MEFRFV4SU4QQXH4VCRCBCD` (30,137 B optimized WASM)
- **Layer-3 Minicrypt Kill-Switch (0 curves, 0 lattices)**: Live 2,144-byte RFC-8391 WOTS+ pure SHA-256 sweep TX `6a1380440a2fbff026e955d912d2c8a49d04c32a31234a74b9502e454b78dca4` (Ledger `#6436491`, `0.004 XLM` fee) ? survives BOTH Shor's algorithm AND a lattice break of ML-DSA-65!
- **2-Phase Grover-Safe Commit-Reveal Seed Recovery Ark (Zero BN254 Weakness)**: Phase 1 TX `da90d914d86cbcfe9c321b57688deb6f06320b01102fc21becfc030bb847557f` -> Phase 2 CAP-87 ML-DSA-65 rotation TX `dc556157f74dfca92b2353536fb5efbf768abc327b0913a5fe268f805fa1b9e4` (Ledger `#6436498`).
- **Totals**: 26/26 Rust tests PASS | 10/10 Live Attack Lab PASS | 3 Live Contracts | 0 stroops drift.
