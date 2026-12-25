#![cfg(test)]

use super::*;
use fips204::ml_dsa_65;
use fips204::traits::{SerDes, Signer as PqSigner};
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::StellarAssetClient,
    Address, BytesN, Env, String,
};

fn gen_pq(env: &Env) -> (BytesN<1952>, ml_dsa_65::PrivateKey) {
    let (pk, sk) = ml_dsa_65::try_keygen().expect("ml-dsa-65 keygen");
    (BytesN::from_array(env, &pk.into_bytes()), sk)
}

fn setup() -> (Env, MinicryptWotsArkClient<'static>, Address, Address, Address) {
    let env = Env::default();
    env.mock_all_auths();
    let cid = env.register(MinicryptWotsArk, ());
    let client = MinicryptWotsArkClient::new(&env, &cid);
    let admin = Address::generate(&env);
    let token = env.register_stellar_asset_contract_v2(admin).address();
    let owner = Address::generate(&env);
    let safe_haven = Address::generate(&env);
    StellarAssetClient::new(&env, &token).mint(&owner, &500_000_000);
    (env, client, token, owner, safe_haven)
}

#[test]
fn test_01_rfc8391_wots_plus_pure_sha256_emergency_sweep_and_replay_block() {
    let (env, client, token, owner, safe_haven) = setup();
    let (pq_pk, _pq_sk) = gen_pq(&env);
    let master_sk_seed = [0xA5u8; 32];
    let pk_seed = [0x19u8; 32];
    let seed_preimage = BytesN::from_array(&env, &[0x77u8; 32]);
    let seed_commit = client.compute_seed_commitment(&seed_preimage);

    // Precompute WOTS+ public key root (for vault_id = 1, safe_haven, 100 XLM)
    let dummy_digest = [0u8; 32];
    let (wots_root, _) = wots::wots_keygen_and_sign(&env, &master_sk_seed, &pk_seed, &dummy_digest);

    let vid = client.create_minicrypt_vault(
        &owner,
        &token,
        &String::from_str(&env, "Minicrypt Layer-3 Treasury"),
        &pq_pk,
        &BytesN::from_array(&env, &pk_seed),
        &wots_root,
        &seed_commit,
        &100_000_000,
    );

    let sweep_digest = client.preview_wots_sweep_digest(&vid, &safe_haven, &100_000_000);
    let (wots_root_check, wots_sig) =
        wots::wots_keygen_and_sign(&env, &master_sk_seed, &pk_seed, &sweep_digest.to_array());
    assert_eq!(wots_root_check, wots_root);
    assert_eq!(wots_sig.len() as usize, wots::WOTS_SIG_BYTES);

    // 1-bit tampered WOTS+ signature MUST be rejected!
    let mut bad_bytes = [0u8; wots::WOTS_SIG_BYTES];
    wots_sig.copy_into_slice(&mut bad_bytes);
    bad_bytes[100] ^= 0x01;
    assert_eq!(
        client.try_execute_wots_emergency_sweep(&vid, &safe_haven, &Bytes::from_slice(&env, &bad_bytes)),
        Err(Ok(ArkError::InvalidWotsSignature))
    );

    // Valid pure-SHA256 RFC-8391 WOTS+ signature sweeps 100% funds!
    let swept = client.execute_wots_emergency_sweep(&vid, &safe_haven, &wots_sig);
    assert_eq!(swept, 100_000_000);
    assert!(client.is_lattice_emergency_active(&vid));
    assert_eq!(token::Client::new(&env, &token).balance(&safe_haven), 100_000_000);

    // One-Time Signature replay MUST fail!
    assert_eq!(
        client.try_execute_wots_emergency_sweep(&vid, &safe_haven, &wots_sig),
        Err(Ok(ArkError::WotsKeyAlreadySpent))
    );

    let sol = client.audit_solvency(&token);
    assert!(sol.is_solvent);
    assert_eq!(sol.live_balance, 0);
    assert_eq!(sol.total_accounted, 0);
}

#[test]
fn test_02_grover_safe_two_phase_commit_reveal_seed_ark_blocks_frontrunner() {
    let (env, client, token, owner, attacker) = setup();
    let (pq_pk_old, _sk_old) = gen_pq(&env);
    let (pq_pk_new, pq_sk_new) = gen_pq(&env);
    let seed_preimage = BytesN::from_array(&env, &[0x5Cu8; 32]);
    let seed_commit = client.compute_seed_commitment(&seed_preimage);

    let vid = client.create_minicrypt_vault(
        &owner,
        &token,
        &String::from_str(&env, "Q-Day Seed Ark"),
        &pq_pk_old,
        &BytesN::from_array(&env, &[1u8; 32]),
        &BytesN::from_array(&env, &[2u8; 32]),
        &seed_commit,
        &50_000_000,
    );

    // Phase 1: Legitimate owner commits H(seed || new_pq_pk || owner) — zero seed leakage!
    let commit_h = client.preview_seed_rescue_commit(&vid, &owner, &seed_preimage, &pq_pk_new);
    client.commit_seed_rescue(&vid, &owner, &commit_h);

    let pop_msg = client.preview_mldsa_pop_msg(&vid, &owner, &pq_pk_new);
    let mut pop_vec = [0u8; 256];
    let pop_len = pop_msg.len() as usize;
    pop_msg.copy_into_slice(&mut pop_vec[..pop_len]);
    let pop_sig = BytesN::from_array(
        &env,
        &pq_sk_new
            .try_sign(&pop_vec[..pop_len], FIPS204_ARK_CONTEXT)
            .expect("sign pop"),
    );

    // Immediate reveal BEFORE 2-ledger anti-frontrun delay MUST fail!
    assert_eq!(
        client.try_reveal_seed_rescue_to_mldsa65(&vid, &owner, &seed_preimage, &pq_pk_new, &pop_sig),
        Err(Ok(ArkError::CommitDelayNotElapsed))
    );

    // Advance 3 ledgers -> Front-runner without matching commit MUST fail!
    env.ledger().with_mut(|l| l.sequence_number += 3);
    assert_eq!(
        client.try_reveal_seed_rescue_to_mldsa65(&vid, &attacker, &seed_preimage, &pq_pk_new, &pop_sig),
        Err(Ok(ArkError::CommitNotFound))
    );

    // Legitimate owner reveals & atomically binds new 1,952-byte ML-DSA-65 key!
    let new_hash = client.reveal_seed_rescue_to_mldsa65(&vid, &owner, &seed_preimage, &pq_pk_new, &pop_sig);
    assert_ne!(new_hash, BytesN::from_array(&env, &[0u8; 32]));
    let v = client.get_vault(&vid);
    assert!(v.seed_rescued);
    assert_eq!(v.ml_dsa_65_pk, pq_pk_new);

    // Double rescue MUST fail
    assert_eq!(
        client.try_reveal_seed_rescue_to_mldsa65(&vid, &owner, &seed_preimage, &pq_pk_new, &pop_sig),
        Err(Ok(ArkError::SeedArkAlreadyRescued))
    );
}
