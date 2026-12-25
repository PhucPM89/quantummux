# QuantumMux v5.0 — 3-Layer Post-Quantum & Pure SHA-256 Minicrypt Treasury on Stellar Protocol 30

> **"Even if Shor breaks every curve AND a future breakthrough breaks NIST lattices — Pure SHA-256 RFC-8391 WOTS+ still saves your treasury."**

- **Live Production App:** https://quantummux.vercel.app
- **Demo Video (1080p Toret Dynamic Walkthrough):** https://youtu.be/11OKNhNHQyU
- **GitHub Repository:** https://github.com/PhucPM89/quantummux
- **Verified Proof Totals:** **26/26** Rust unit tests PASS (`0` warnings) · **10/10** Live Attack Lab PASS · **3** Live Protocol 30 Contracts · **0 stroops** solvency drift

---

## v5.0 First-Principles Breakthroughs (Red-Team Hardened)

1. **Layer-3 Minicrypt Nuclear Kill-Switch — Native On-Chain RFC-8391 `WOTS+` (Pure SHA-256, 0 Curves, 0 Lattices):**
   - Contract `MinicryptWotsArk` (`CBN7RMRLQOTW5ZS2TFRWTUQQSOW25RR4G4MEFRFV4SU4QQXH4VCRCBCD`, `30,137 B` optimized WASM).
   - Survives BOTH Shor's algorithm (breaks Ed25519/P-256/RSA/BN254) AND a SIKE/Rainbow-style lattice break of NIST FIPS-204 `ML-DSA-65`.
   - Signature is **2,144 bytes** (35% smaller than `ML-DSA-65`'s 3,309 bytes) with a 32-byte compressed root.
   - **Live On-Chain Proof (Ledger `#6436842`):** Swept 100% of vault funds via pure SHA-256 `WOTS+` for **`0.00409 XLM`** (`minResourceFee = 40,900 stroops`) — TX [`6a138044...b78dca4`](https://stellar.expert/explorer/testnet/tx/6a1380440a2fbff026e955d912d2c8a49d04c32a31234a74b9502e454b78dca4).
2. **2-Phase Grover-Safe Commit-Reveal Seed Recovery Ark (Zero BN254 Quantum Weakness):**
   - Replaces quantum-broken Groth16 recovery with a 2-phase SHA-256 commit-reveal binding `(network_id, contract_address, vault_id, claimer, seed_preimage, new_ml_dsa_pk_hash)` plus contract-and-claimer-bound CAP-87 `ML-DSA-65` Proof-of-Possession, automatic commit cleanup, and zero-root rejection.
   - **Live On-Chain Proof:** Phase 1 Commit TX [`443e8845...c44ba0a`](https://stellar.expert/explorer/testnet/tx/443e884581227a177112432e0ecf9bbda47bd62c7c1d99fe081e134e4c44ba0a) (`#6436844`) → Phase 2 CAP-87 Rotation TX [`dc556157...5fa1b9e4`](https://stellar.expert/explorer/testnet/tx/dc556157f74dfca92b2353536fb5efbf768abc327b0913a5fe268f805fa1b9e4) (`#6436851`, **`0.00443 XLM`**).
3. **Dual-Curve Trustless NUMS Proof-of-Shor Canary (`Ed25519` + `NIST P-256`) & Autonomous `PqAccount::__check_auth` Lockdown:**
   - `QuantumMux` (`CCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVJHRJ`, `77,993 B`) + `PqAccount` (`CCDE423F3WUQYKETYMQY72XM6PJRJMQE244C75STOHWNVJNWWKJ2ORMY`, `21,812 B`, `AuthMode::PasskeyWithPqQDayAutoUpgrade`, bind TX [`419b5cca...daea0a39`](https://stellar.expert/explorer/testnet/tx/419b5cca67d0a6864aef0d1c54935aa1a91f9e9375de3e04e723c471daea0a39), `#6436138`).
   - Monitors BOTH Ed25519 NUMS (`GB5HTO2W3ZKLV5GMVY7DIHFWWZN3IQDSFV7SGWKZFWBLYQVNRVVHKLHR`) and secp256r1 NUMS (`04615483...79d4`, seed `QuantumMux:NUMS:secp256r1:ShorCanary:v4:1`). The instant Shor's algorithm breaks either curve, every bound `PqAccount` autonomously kills Passkey fast-path (`PasskeyKilledByQDay`) and locks into strict CAP-87 `ML-DSA-65` with zero user migration TXs.
4. **1,024-Leaf Grover-Safe SHA-256 Merkle PQ Payroll (`3.23 B / recipient`) + CAP-84 `W...` Bit-63 Namespaces + Live Published-Key Honeypot:**
   - Amortizes one 3,309-byte `ML-DSA-65` signature across 1,024 zero-reserve CAP-84 `W...` payouts with `u128` bitmap double-claim defense, live Mainnet Day-0 Ed25519 Exposure X-Ray (`4.04B+ XLM` SDF & CEX hot wallets), and an active Published-Key Breach Honeypot judges can attack live on the homepage.

## Additional Verified Live Protocol 30 Testnet Proofs
- **1,024-Leaf Grover-Safe PQ Merkle Batch Commit (Ledger `#6433512`):** https://stellar.expert/explorer/testnet/tx/753d91dda57742ffdeae75f591388c753c6d10d7e11fa24f60a737a8adcb50f7
- **Live Published-Key Honeypot Trap Auto-Killing Hot Session (Ledger `#6433508`):** https://stellar.expert/explorer/testnet/tx/cee6f4b2acecadc18d50fb3217027310bd8eea0e404fc6d8fc89db3ea43c7fbc
- **Global NUMS Proof-of-Shor Bounty Funded (10 XLM, Ledger `#6433505`):** https://stellar.expert/explorer/testnet/tx/3b0a9db347045a8c11b7cfc21bb88d29c4ee60e7f2a069391ccf0279db2f825c

## Verification Suite
- `cargo test --workspace` → **26/26 PASS** (`19` `quantum_mux` + `5` `pq_account` + `2` `minicrypt_ark`, `0` warnings)
- Live Production Attack Lab (`https://quantummux.vercel.app`) → **10/10 PASS** (`1` solvency control + `9/9` live exploits blocked)
- Exact Solvency Invariant → **`162.99 / 162.99 XLM`** (`QuantumMux`) & **`25.00 / 25.00 XLM`** (`MinicryptWotsArk`), **`0` stroops drift**
