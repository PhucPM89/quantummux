# QuantumMux v3.0 — Here Is Our Live Private Key. Try To Steal The Vault.

**Self-Defending Post-Quantum Protocol for Stellar Protocol 30 ("Bell"): Live Published-Key Breach Honeypot · Zero-Oracle NUMS Proof-of-Shor Circuit Breaker · Stellar Mainnet Day-0 `G...` Exposure X-Ray · `1,024×` Grover-Safe PQ Merkle Clearing (`3.23 B/recipient`) · `2⁶⁴` CAP-84 `W...` Omnibus Vault · Open-Source Watchtower Daemon.**

Built natively on **Stellar Protocol 30 ("Bell")** (`soroban-sdk 30.0.0`, `stellar-cli 30.1.0`, `@stellar/stellar-sdk`).

---

## Live Links & On-Chain Proof (Zero Wallet Required)

- **Live Web App (Mainnet Day-0 X-Ray + Live Published-Key Honeypot + 1,024× Merkle Claimer):** https://quantummux.vercel.app
- **Demo Video (1080p Live Walkthrough):** https://youtu.be/cC8xQop_wz8
- **Source Code (MIT, 19/19 Rust tests):** https://github.com/PhucPM89/quantummux
- **`QuantumMux v3.0` Contract (`69,592 B` WASM · 63 exported fns):** https://stellar.expert/explorer/testnet/contract/CD2C566I3FOSMCANZFL2O6HOXNGC3NOYK72SIPOIWCPJYEEDL6HHHFW7
- **`PqAccount` Smart Account (`10,362 B` WASM · `HybridEd25519AndPq`):** https://stellar.expert/explorer/testnet/contract/CCYVMX2UHZEJ7XJLTR57VBXL3MKVBFUV3DUYX7CCRFIFG3T7RRFPRGSE
- **Zero-Backdoor NUMS Proof-of-Shor Canary (`10.00 XLM` live white-hat bounty):** `GB5HTO2W3ZKLV5GMVY7DIHFWWZN3IQDSFV7SGWKZFWBLYQVNRVVHKLHR` · Bounty TX: https://stellar.expert/explorer/testnet/tx/0ef55a55ea784d6b89ea9a9eecd0390a7c804e3010cb8dea622ec82ab4996e13
- **Live Published-Key Honeypot Trap TX (`#9999` auto-kills hot session on-chain):** https://stellar.expert/explorer/testnet/tx/29188888443ca40d238d89e3633c62c309c34211eb65535e20bf7151423f9782
- **1,024-Recipient Grover-Safe PQ Merkle Batch Commit (`1` ML-DSA-65 sig = `3.23 B/recipient`):** https://stellar.expert/explorer/testnet/tx/03e61173a99a761477c3eaca527fdd50b4fdec4c4a19d0f7869770a02c2fd0b3
- **Hash-Only Leaf `#0` Claim (`0` ML-DSA-65 sigs · `320 B` SHA-256 proof):** https://stellar.expert/explorer/testnet/tx/43b15f0584f6a9516719ee2f75fe0dc82f0c8cec74373aa5351808918931f6a8
- **Live `PqAccount::__check_auth` (Hybrid Ed25519 + ML-DSA-65 → `W...`):** https://stellar.expert/explorer/testnet/tx/f255f72dd874b364739f5b5592bec26023b10e29fdef79cc2b05e1a3ca1e4242

---

## Why QuantumMux v3.0 Exists

1. **Every Stellar `G...` Address Is Born Quantum-Exposed (Day 0):**
   Unlike Bitcoin (`P2PKH`) or Ethereum (`Keccak-256`), Stellar SEP-23 `G...` addresses encode the **raw 32-byte Ed25519 public key directly**. Even cold treasuries that have never sent a transaction — including **4.04 billion XLM in SDF's own Mainnet Enterprise Fund** — expose their raw Ed25519 public keys on Mainnet right now.
2. **Real Hacks Happen TODAY (Stolen Hot Keys), Not Just 2035:**
   Pure cold ML-DSA-65 vaults kill operational speed; classic Ed25519 hot wallets lose 100% in 5 seconds when a server secret leaks. QuantumMux v3.0 introduces **Active Breach Honeypot Tripwires** (try stealing our intentionally published live secret key `S...` on Vault `#9999` right on our homepage!) plus a **Zero-Oracle Nothing-Up-My-Sleeve (NUMS) Proof-of-Shor Global Circuit Breaker** whose private key no human on Earth knows (`8 * hash_to_curve("QuantumMux:NUMS:ProofOfShorCanary:StellarProtocol30:v1" || 3)`).
3. **Shattering the `3,309-Byte` NIST ML-DSA-65 Bandwidth Wall (`1,024×` Compression):**
   Paying 1,024 recipients with individual ML-DSA-65 signatures requires `3.39 MB` of signatures. QuantumMux v3.0 commits a domain-separated (`0x00`/`0x01`) SHA-256 Merkle root under **ONE ML-DSA-65 signature (`3.23 B/recipient`)**, allowing all 1,024 zero-reserve CAP-84 `W...` recipients to claim permissionlessly using **pure 128-bit Grover-safe SHA-256 proofs (`320 B`)** protected by a bit-packed `u128` bitmap (`128` claims per storage slot).

---

## Independent Zero-Key Verification (30 Seconds)

```bash
git clone https://github.com/PhucPM89/quantummux.git
cd quantummux

# 19/19 Rust unit & adversarial security tests (0 warnings)
cargo test

# Independent zero-backdoor math proof for NUMS Curve25519 Q-Day Canary
cd scripts && npm install && node verify-nums-canary.mjs

# Independent live Stellar Protocol 30 Testnet audit (0 keys, 0 stroops drift)
node verify-live-testnet.mjs

# Open-source Zero-Key Watchtower Daemon (solvency + Q-Day + honeypot + recovery veto)
cd ../watchtower && npm install && node quantummux-watchtower.mjs --once
```

---

## Honest Boundaries

- **Mainnet Read / Testnet Write:** Mainnet Day-0 `G...` Exposure X-Ray and Live SVG Badges (`/api/quantum-badge/[address]`) query **Stellar Public Mainnet** live today (`horizon.stellar.org` + `mainnet.sorobanrpc.com`). `QuantumMux v3.0` and `PqAccount` run on **Stellar Protocol 30 Testnet** so judges can fire live honeypot attacks, claim Merkle leaves, and mint vaults at zero Mainnet cost.
- **L1 Fee-Payer Envelope:** Stellar Protocol 30 natively verifies `ML-DSA-65` inside Soroban (`CAP-87`) while outer L1 envelopes still use an Ed25519 fee-payer; QuantumMux enforces post-quantum authorization at the custody & `__check_auth` layer so a compromised fee-payer can never move funds.
