# QuantumMux v3.0 — CAP-84 W... Muxed Custody, CAP-87 NIST FIPS-204 ML-DSA-65, Autonomous Q-Day Passkey-to-PQ Lockdown & 1,024-Leaf Grover-Safe Merkle Payroll on Stellar Protocol 30

**Live Production App:** https://quantummux.vercel.app  
**GitHub Repository:** https://github.com/PhucPM89/quantummux  
**Live Protocol 30 Contracts:**
- `QuantumMux v3.0` (`69,817 B` WASM · 64 fns): `CCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVJHRJ`
- `PqAccount v3.0` (`13,607 B` WASM · Read-Only `CustomAccountInterface::__check_auth` with Autonomous Q-Day Auto-Lockdown): `CCDE423F3WUQYKETYMQY72XM6PJRJMQE244C75STOHWNVJNWWKJ2ORMY`

## Problem Statement
Classic Ed25519/secp256r1 accounts face harvest-now-decrypt-later quantum risk, yet pure ML-DSA-65 (3,309-byte signatures) creates UX friction today and requires manual emergency migration if Shor's algorithm arrives suddenly.

## Architecture & First-Principles Breakthroughs (QuantumMux v3.0)
1. **Autonomous Cross-Contract Q-Day Post-Quantum Auto-Lockdown (`PqAccount::__check_auth` + `QuantumMux::is_qday_active`):**
   - `PqAccount v3.0` (`AuthMode::PasskeyWithPqQDayAutoUpgrade`) lets users sign everyday outbound Soroban DeFi transactions with **1-tap Hardware Passkey (`secp256r1`)** today, while self-admin calls (`update_keys`, `set_frozen`, `bind_qday_canary`) ALWAYS require full NIST FIPS-204 `ML-DSA-65`.
   - On every `__check_auth` call (strictly read-only, zero storage writes, zero footprint contention!), `PqAccount` queries `QuantumMux::is_qday_active()` against the backdoor-free **NUMS Proof-of-Shor Canary (`GB5HTO2W3ZKLV5GMVY7DIHFWWZN3IQDSFV7SGWKZFWBLYQVNRVVHKLHR`)**. The exact ledger anyone proves Ed25519 is broken, **every bound `PqAccount` autonomously kills Passkey fast-path (`PasskeyKilledByQDay`) and upgrades to 100% pure NIST FIPS-204 `ML-DSA-65` with ZERO user migration transactions!**
2. **CAP-84 `W...` Bit-63 Namespace Separation & CAP-87 Native `ML-DSA-65` Custody:** Separates managed institutional sub-accounts `[1, 2^63-1]` from permissionless self-derived PQ sub-accounts `[2^63, 2^64-1]` with PoP label binding, scoped Ed25519 sessions + 1-TX kill switch, M-of-N PQ guardians, and active Published-Key Breach Honeypot.
3. **1,024-Leaf Grover-Safe SHA-256 Merkle PQ Payroll (`3.23 B / recipient`):** Amortizes one 3,309-byte ML-DSA-65 signature across 1,024 CAP-84 `W...` recipients with hash-only claims.

## Verified Live Protocol 30 Testnet Proofs
- **v3.0 Live Bind NUMS Q-Day Canary + `secp256r1` Passkey Auto-Lockdown to `PqAccount` (Ledger `#6433522`):** `https://stellar.expert/explorer/testnet/tx/83d81d80f50e131da8d1fa11f915c6417438d87bb918e18bdb446adf33e0c782`
- **Live `PqAccount::__check_auth` Hybrid Ed25519+ML-DSA-65 -> CAP-84 `W...` Deposit (Ledger `#6433521`):** `https://stellar.expert/explorer/testnet/tx/8e04d6ac3b1120a781908ca952b460f3a31360d8ef98b522a9ba175dfe75c940`
- **1,024-Leaf Grover-Safe PQ Merkle Batch Commit (Ledger `#6433512`):** `https://stellar.expert/explorer/testnet/tx/753d91dda57742ffdeae75f591388c753c6d10d7e11fa24f60a737a8adcb50f7`
- **Live Published-Key Honeypot Trap Auto-Killing Hot Session (Ledger `#6433508`):** `https://stellar.expert/explorer/testnet/tx/cee6f4b2acecadc18d50fb3217027310bd8eea0e404fc6d8fc89db3ea43c7fbc`
- **Global NUMS Proof-of-Shor Bounty Funded (10 XLM, Ledger `#6433505`):** `https://stellar.expert/explorer/testnet/tx/3b0a9db347045a8c11b7cfc21bb88d29c4ee60e7f2a069391ccf0279db2f825c`

## Verification Suite
- `cargo test --workspace` -> **22/22 PASS** across 2 crates (`17` `quantum_mux` + `5` `pq_account`, `0` warnings)
- `cd scripts && npm install && node verify-live-testnet.mjs` -> **100% PASS** (`162.99/162.99 XLM`, `0` stroops solvency drift, `PqAccount mode=2`)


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
