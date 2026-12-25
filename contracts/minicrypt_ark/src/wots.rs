//! QuantumMux v5.0 — Native On-Chain RFC-8391 WOTS+ (Winternitz One-Time Signature)
//! Pure Minicrypt (SHA-256 ONLY — 0 elliptic curves, 0 lattices!).
//!
//! Parameters: w = 16 (4-bit nibbles), n = 32 bytes (SHA-256),
//!   len1 = 64 message chains, len2 = 3 checksum chains => len = 67 chains total.
//!   Signature size: 67 * 32 = 2,144 bytes (35% SMALLER than ML-DSA-65's 3,309 bytes!).
//!   Public key size: 32 bytes (SHA-256 compression of 67 chain endpoints + pk_seed)!
//!
//! Security: Survives BOTH Shor's algorithm (breaks Ed25519/P-256/RSA/BN254) AND any
//! future SIKE/Rainbow-style cryptanalytic break of NIST ML-DSA-65 (Module-LWE)!

use soroban_sdk::{Bytes, BytesN, Env};

pub const WOTS_LEN1: usize = 64;
pub const WOTS_LEN2: usize = 3;
pub const WOTS_LEN: usize = WOTS_LEN1 + WOTS_LEN2; // 67 chains
pub const WOTS_SIG_BYTES: usize = WOTS_LEN * 32; // 2,144 bytes

/// Domain-separated RFC-8391-style WOTS+ chaining step:
/// F(pk_seed, chain_idx, step_idx, x) = SHA-256("QMUX:WOTS+:V5:" || pk_seed || chain_idx || step_idx || x)
fn chain_step(env: &Env, pk_seed: &[u8; 32], chain_idx: u8, step_idx: u8, val: &[u8; 32]) -> [u8; 32] {
    let mut buf = [0u8; 14 + 32 + 2 + 32];
    buf[0..14].copy_from_slice(b"QMUX:WOTS+:V5:");
    buf[14..46].copy_from_slice(pk_seed);
    buf[46] = chain_idx;
    buf[47] = step_idx;
    buf[48..80].copy_from_slice(val);
    env.crypto()
        .sha256(&Bytes::from_slice(env, &buf))
        .to_array()
}

/// Apply `steps` chaining hashes starting from `start_step` on chain `chain_idx`.
fn chain_advance(
    env: &Env,
    pk_seed: &[u8; 32],
    chain_idx: u8,
    start_step: u8,
    steps: u8,
    input: [u8; 32],
) -> [u8; 32] {
    let mut cur = input;
    let mut s = 0u8;
    while s < steps {
        cur = chain_step(env, pk_seed, chain_idx, start_step + s, &cur);
        s += 1;
    }
    cur
}

/// Decompose 32-byte digest into 64 base-16 digits + 3 base-16 checksum digits (total 67 digits in 0..=15).
/// Checksum prevents any existential forgery by advancing already-revealed signature chains!
pub fn msg_to_wots_digits(digest32: &[u8; 32]) -> [u8; WOTS_LEN] {
    let mut digits = [0u8; WOTS_LEN];
    let mut csum: u32 = 0;
    let mut i = 0;
    while i < 32 {
        let hi = (digest32[i] >> 4) & 0x0f;
        let lo = digest32[i] & 0x0f;
        digits[2 * i] = hi;
        digits[2 * i + 1] = lo;
        csum += (15 - hi as u32) + (15 - lo as u32);
        i += 1;
    }
    // Max csum = 64 * 15 = 960 < 16^3 = 4096 -> fits cleanly in 3 base-16 digits (big-endian)
    digits[64] = ((csum >> 8) & 0x0f) as u8;
    digits[65] = ((csum >> 4) & 0x0f) as u8;
    digits[66] = (csum & 0x0f) as u8;
    digits
}

/// Verify an RFC-8391 WOTS+ signature over `msg_digest32` against compressed 32-byte `expected_pk_root`:
///   expected_pk_root == SHA-256("QMUX:WOTS+:PK:" || pk_seed || endpoint_0 || ... || endpoint_66)
///
/// Advances each of the 67 signature elements by `(15 - digit[i])` steps to reconstruct the exact
/// 67 public key endpoints, then hashes them into the 32-byte root!
pub fn verify_wots_plus(
    env: &Env,
    pk_seed: &BytesN<32>,
    expected_pk_root: &BytesN<32>,
    msg_digest32: &BytesN<32>,
    sig_bytes: &Bytes,
) -> bool {
    if sig_bytes.len() as usize != WOTS_SIG_BYTES {
        return false;
    }
    let seed_arr = pk_seed.to_array();
    let digest_arr = msg_digest32.to_array();
    let digits = msg_to_wots_digits(&digest_arr);

    let mut root_pre = Bytes::from_slice(env, b"QMUX:WOTS+:PK:");
    root_pre.append(&Bytes::from_slice(env, &seed_arr));

    let mut i = 0usize;
    while i < WOTS_LEN {
        let mut elem = [0u8; 32];
        let start = (i * 32) as u32;
        let slice = sig_bytes.slice(start..start + 32);
        slice.copy_into_slice(&mut elem);

        let d = digits[i];
        let rem = 15u8 - d;
        let endpoint = chain_advance(env, &seed_arr, i as u8, d, rem, elem);
        root_pre.append(&Bytes::from_slice(env, &endpoint));
        i += 1;
    }

    let computed_root: BytesN<32> = env.crypto().sha256(&root_pre).into();
    computed_root == *expected_pk_root
}

/// Test/Prover helper: generate WOTS+ (pk_root, sig) from a 32-byte master secret seed.
#[cfg(test)]
pub fn wots_keygen_and_sign(
    env: &Env,
    master_sk_seed: &[u8; 32],
    pk_seed: &[u8; 32],
    msg_digest32: &[u8; 32],
) -> (BytesN<32>, Bytes) {
    let digits = msg_to_wots_digits(msg_digest32);
    let mut root_pre = Bytes::from_slice(env, b"QMUX:WOTS+:PK:");
    root_pre.append(&Bytes::from_slice(env, pk_seed));
    let mut sig = Bytes::new(env);

    for i in 0..WOTS_LEN {
        let mut sk_pre = [0u8; 15 + 32 + 1];
        sk_pre[0..15].copy_from_slice(b"QMUX:WOTS+:SK0:");
        sk_pre[15..47].copy_from_slice(master_sk_seed);
        sk_pre[47] = i as u8;
        let sk_i = env.crypto().sha256(&Bytes::from_slice(env, &sk_pre)).to_array();

        let sig_i = chain_advance(env, pk_seed, i as u8, 0, digits[i], sk_i);
        sig.append(&Bytes::from_slice(env, &sig_i));

        let pk_i = chain_advance(env, pk_seed, i as u8, digits[i], 15 - digits[i], sig_i);
        root_pre.append(&Bytes::from_slice(env, &pk_i));
    }

    let pk_root: BytesN<32> = env.crypto().sha256(&root_pre).into();
    (pk_root, sig)
}
