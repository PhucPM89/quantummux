#![cfg(test)]

use super::*;
use ed25519_dalek::{Signer as EdSigner, SigningKey as EdSigningKey};
use fips204::ml_dsa_65;
use fips204::traits::{SerDes, Signer};
use soroban_sdk::{
    testutils::{Address as _, Ledger as _, MuxedAddress as _},
    token::{Client as TokenClient, StellarAssetClient},
    Address, Bytes, BytesN, Env, MuxedAddress, String,
};

extern crate std;

fn gen_pq_keypair(env: &Env) -> (BytesN<1952>, ml_dsa_65::PrivateKey) {
    let (pk, sk) = ml_dsa_65::try_keygen().expect("ml-dsa-65 keygen");
    let pk_bytes = pk.into_bytes();
    (BytesN::from_array(env, &pk_bytes), sk)
}

fn sign_pq(env: &Env, sk: &ml_dsa_65::PrivateKey, msg: &Bytes) -> BytesN<3309> {
    let mut raw = std::vec![0u8; msg.len() as usize];
    msg.copy_into_slice(&mut raw);
    let sig = sk.try_sign(&raw, FIPS204_CONTEXT).expect("ml-dsa-65 sign");
    BytesN::from_array(env, &sig)
}

fn gen_ed_keypair(env: &Env, seed: [u8; 32]) -> (BytesN<32>, EdSigningKey) {
    let sk = EdSigningKey::from_bytes(&seed);
    let pk = BytesN::from_array(env, &sk.verifying_key().to_bytes());
    (pk, sk)
}

fn sign_ed(env: &Env, sk: &EdSigningKey, msg: &Bytes) -> BytesN<64> {
    let mut raw = std::vec![0u8; msg.len() as usize];
    msg.copy_into_slice(&mut raw);
    let sig = sk.sign(&raw);
    BytesN::from_array(env, &sig.to_bytes())
}

fn register_managed_helper(
    env: &Env,
    client: &QuantumMuxClient,
    admin_sk: &ml_dsa_65::PrivateKey,
    sub_id: u64,
    label: &str,
    owner_pk: &BytesN<1952>,
    owner_sk: &ml_dsa_65::PrivateKey,
    admin_nonce: u64,
    deadline: u64,
) -> SubAccount {
    let label_str = String::from_str(env, label);
    let pop_msg = client.preview_register_self_msg(&sub_id, &label_str, owner_pk);
    let pop_sig = sign_pq(env, owner_sk, &pop_msg);
    let admin_msg = client.preview_register_managed_msg(&sub_id, &label_str, owner_pk, &admin_nonce, &deadline);
    let admin_sig = sign_pq(env, admin_sk, &admin_msg);
    client.register_managed_sub(
        &sub_id,
        &label_str,
        owner_pk,
        &pop_sig,
        &admin_nonce,
        &deadline,
        &admin_sig,
    )
}

fn setup_env() -> (
    Env,
    Address,
    QuantumMuxClient<'static>,
    ml_dsa_65::PrivateKey,
    Address,
    Address,
    Address,
) {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(1_800_000_000);

    let (admin_pk, admin_sk) = gen_pq_keypair(&env);
    let vault_id = env.register(QuantumMux, (admin_pk,));
    let client = QuantumMuxClient::new(&env, &vault_id);

    let token_admin = Address::generate(&env);
    let xlm = env
        .register_stellar_asset_contract_v2(token_admin.clone())
        .address();
    let usdc = env.register_stellar_asset_contract_v2(token_admin).address();

    let depositor = Address::generate(&env);
    StellarAssetClient::new(&env, &xlm).mint(&depositor, &10_000_000_000);
    StellarAssetClient::new(&env, &usdc).mint(&depositor, &10_000_000_000);

    (env, vault_id, client, admin_sk, xlm, usdc, depositor)
}

#[test]
fn test_permissionless_derived_self_registration_cap84_deposit_and_cap87_withdraw() {
    let (env, vault_id, client, _admin_sk, xlm, _usdc, depositor) = setup_env();
    let (alice_pk, alice_sk) = gen_pq_keypair(&env);

    // Audit Fix #1 + Bit-63 Namespace Partition: derived sub_id always has MSB bit 63 set
    let derived_id = client.derive_sub_id(&alice_pk);
    assert!(derived_id >= DERIVED_SUB_ID_FLAG);
    let label = String::from_str(&env, "Alice Sovereign PQ");
    let pop_msg = client.preview_register_self_msg(&derived_id, &label, &alice_pk);
    let pop_sig = sign_pq(&env, &alice_sk, &pop_msg);
    let sub = client.register_self_pq(&label, &alice_pk, &pop_sig);
    assert_eq!(sub.sub_id, derived_id);

    // Real CAP-84 W... MuxedAddress targeting (vault_id, derived_id)
    let alice_w: MuxedAddress = MuxedAddress::new(vault_id.clone(), derived_id);
    assert_eq!(alice_w.address(), vault_id);
    assert_eq!(alice_w.id(), Some(derived_id));
    assert!(alice_w.to_strkey().len() > 50);

    // Audit Fix #5: deposit_muxed rejects from == vault_addr explicitly
    assert_eq!(
        client.try_deposit_muxed(&vault_id, &alice_w, &xlm, &100_000),
        Err(Ok(VaultError::SelfTransferNotAllowed))
    );

    let bal_after_dep = client.deposit_muxed(&depositor, &alice_w, &xlm, &800_000_000);
    assert_eq!(bal_after_dep, 800_000_000);

    // Real NIST FIPS-204 ML-DSA-65 signed withdrawal
    let recipient = Address::generate(&env);
    let recipient_muxed: MuxedAddress = recipient.clone().into();
    let deadline = 1_800_003_600u64;
    let msg = client.preview_withdraw_message(
        &derived_id,
        &xlm,
        &recipient_muxed,
        &300_000_000,
        &0,
        &deadline,
    );
    let sig = sign_pq(&env, &alice_sk, &msg);

    let rem = client.withdraw_pq(
        &derived_id,
        &xlm,
        &recipient_muxed,
        &300_000_000,
        &0,
        &deadline,
        &sig,
    );
    assert_eq!(rem, 500_000_000);
    assert_eq!(TokenClient::new(&env, &xlm).balance(&recipient), 300_000_000);

    // Replay attack MUST fail on monotonic nonce
    assert_eq!(
        client.try_withdraw_pq(
            &derived_id,
            &xlm,
            &recipient_muxed,
            &300_000_000,
            &0,
            &deadline,
            &sig,
        ),
        Err(Ok(VaultError::InvalidNonce))
    );

    let sol = client.audit_solvency(&xlm);
    assert!(sol.is_solvent);
    assert_eq!(sol.live_balance, 500_000_000);
    assert_eq!(sol.total_accounted, 500_000_000);
}

#[test]
#[should_panic]
fn test_rogue_key_pop_attack_on_register_self_panics() {
    let (env, _vault_id, client, _admin_sk, _xlm, _usdc, _depositor) = setup_env();
    let (victim_pk, _victim_sk) = gen_pq_keypair(&env);
    let (_eve_pk, eve_sk) = gen_pq_keypair(&env);

    let derived_id = client.derive_sub_id(&victim_pk);
    let label = String::from_str(&env, "Rogue");
    let pop_msg = client.preview_register_self_msg(&derived_id, &label, &victim_pk);
    let forged_pop = sign_pq(&env, &eve_sk, &pop_msg);

    // Eve cannot register victim_pk without owning victim_sk!
    client.register_self_pq(&label, &victim_pk, &forged_pop);
}

#[test]
#[should_panic]
fn test_mempool_label_spoof_on_register_self_panics() {
    let (env, _vault_id, client, _admin_sk, _xlm, _usdc, _depositor) = setup_env();
    let (alice_pk, alice_sk) = gen_pq_keypair(&env);
    let derived_id = client.derive_sub_id(&alice_pk);
    let honest_label = String::from_str(&env, "Alice Treasury");
    let spoofed_label = String::from_str(&env, "Spoofed Phishing Label");
    let pop_msg = client.preview_register_self_msg(&derived_id, &honest_label, &alice_pk);
    let pop_sig = sign_pq(&env, &alice_sk, &pop_msg);
    // Relayer swaps label in mempool -> PoP verification MUST panic!
    client.register_self_pq(&spoofed_label, &alice_pk, &pop_sig);
}

#[test]
#[should_panic]
fn test_quantum_attack_one_bit_tampered_mldsa65_sig_panics() {
    let (env, vault_id, client, admin_sk, xlm, _usdc, depositor) = setup_env();
    let (alice_pk, alice_sk) = gen_pq_keypair(&env);
    let deadline = 1_800_003_600u64;
    register_managed_helper(&env, &client, &admin_sk, 1002, "Tamper Vault", &alice_pk, &alice_sk, 0, deadline);

    let alice_w: MuxedAddress = MuxedAddress::new(vault_id, 1002);
    client.deposit_muxed(&depositor, &alice_w, &xlm, &500_000_000);

    let attacker_muxed: MuxedAddress = Address::generate(&env).into();
    let msg = client.preview_withdraw_message(&1002, &xlm, &attacker_muxed, &500_000_000, &0, &deadline);
    let mut bad_bytes = sign_pq(&env, &alice_sk, &msg).to_array();
    bad_bytes[42] ^= 0x01; // Flip 1 bit in 3,309-byte ML-DSA-65 signature
    let tampered_sig = BytesN::from_array(&env, &bad_bytes);

    client.withdraw_pq(&1002, &xlm, &attacker_muxed, &500_000_000, &0, &deadline, &tampered_sig);
}

#[test]
fn test_per_token_policy_isolation_admin_rotation_lockdown_and_surplus_attribution() {
    let (env, vault_id, client, admin_sk, xlm, usdc, depositor) = setup_env();
    let (admin_pk2, admin_sk2) = gen_pq_keypair(&env);
    let (alice_pk, alice_sk) = gen_pq_keypair(&env);
    let (alice_pk2, alice_sk2) = gen_pq_keypair(&env);
    let (bob_pk, bob_sk) = gen_pq_keypair(&env);
    let deadline = 1_800_003_600u64;

    register_managed_helper(&env, &client, &admin_sk, 3001, "Alice Desk", &alice_pk, &alice_sk, 0, deadline);
    register_managed_helper(&env, &client, &admin_sk, 3002, "Bob Desk", &bob_pk, &bob_sk, 1, deadline);

    // Audit Fix #4 + v2.2 QM-CRIT-3: Rotate vault admin ML-DSA-65 key with mandatory PoP (admin_nonce = 2 -> 3)
    let rot_admin_msg = client.preview_rotate_admin_msg(&admin_pk2, &2, &deadline);
    let rot_admin_sig = sign_pq(&env, &admin_sk, &rot_admin_msg);
    let rot_admin_pop = sign_pq(&env, &admin_sk2, &client.preview_admin_pop_msg(&admin_pk2));
    client.rotate_admin_pq_key(&admin_pk2, &rot_admin_pop, &2, &deadline, &rot_admin_sig);

    let alice_w: MuxedAddress = MuxedAddress::new(vault_id.clone(), 3001);
    let bob_w: MuxedAddress = MuxedAddress::new(vault_id.clone(), 3002);
    client.deposit_muxed(&depositor, &alice_w, &xlm, &600_000_000);
    client.deposit_muxed(&depositor, &alice_w, &usdc, &600_000_000);

    // Audit Fix #2: Set strict per-token limits ONLY for XLM (per_tx=200M, daily=250M); USDC remains independent!
    let pol_msg = client.preview_token_policy_msg(&3001, &xlm, &200_000_000, &250_000_000, &0, &deadline);
    let pol_sig = sign_pq(&env, &alice_sk, &pol_msg);
    client.update_token_policy_pq(&3001, &xlm, &200_000_000, &250_000_000, &0, &deadline, &pol_sig);

    // 1. Transfer 200M XLM internally #3001 -> #3002 (nonce 1)
    let msg_xlm1 = client.preview_internal_msg(&3001, &3002, &xlm, &200_000_000, &1, &deadline);
    let sig_xlm1 = sign_pq(&env, &alice_sk, &msg_xlm1);
    let (a_xlm, b_xlm) = client.transfer_internal_pq(&3001, &bob_w, &xlm, &200_000_000, &1, &deadline, &sig_xlm1);
    assert_eq!((a_xlm, b_xlm), (400_000_000, 200_000_000));

    // Second 100M XLM same day exceeds 250M XLM daily limit -> REJECTED!
    let msg_xlm2 = client.preview_internal_msg(&3001, &3002, &xlm, &100_000_000, &2, &deadline);
    let sig_xlm2 = sign_pq(&env, &alice_sk, &msg_xlm2);
    assert_eq!(
        client.try_transfer_internal_pq(&3001, &bob_w, &xlm, &100_000_000, &2, &deadline, &sig_xlm2),
        Err(Ok(VaultError::DailyLimitExceeded))
    );

    // Meanwhile 500M USDC withdrawal succeeds unaffected because USDC has its own isolated policy!
    let out: MuxedAddress = Address::generate(&env).into();
    let msg_usdc = client.preview_withdraw_message(&3001, &usdc, &out, &500_000_000, &2, &deadline);
    let sig_usdc = sign_pq(&env, &alice_sk, &msg_usdc);
    assert_eq!(client.withdraw_pq(&3001, &usdc, &out, &500_000_000, &2, &deadline, &sig_usdc), 100_000_000);

    // 2. Direct out-of-band SAC W... deposit attributed with NEW rotated admin_sk2 (admin_nonce = 3)
    TokenClient::new(&env, &xlm).transfer(&depositor, &bob_w, &150_000_000);
    let ref1 = BytesN::from_array(&env, &[9u8; 32]);
    let over_msg = client.preview_credit_direct_message(&3002, &xlm, &150_000_001, &ref1, &3, &deadline);
    assert_eq!(
        client.try_credit_direct_muxed_deposit(&3002, &xlm, &150_000_001, &ref1, &3, &deadline, &sign_pq(&env, &admin_sk2, &over_msg)),
        Err(Ok(VaultError::ExceedsUnattributedSurplus))
    );
    let ok_attr = client.preview_credit_direct_message(&3002, &xlm, &150_000_000, &ref1, &3, &deadline);
    assert_eq!(
        client.credit_direct_muxed_deposit(&3002, &xlm, &150_000_000, &ref1, &3, &deadline, &sign_pq(&env, &admin_sk2, &ok_attr)),
        350_000_000
    );

    // 3. Lockdown blocks key rotation & withdrawals until unfrozen
    let msg_frz = client.preview_lockdown_message(&3001, &true, &3, &deadline);
    client.set_lockdown(&3001, &true, &3, &deadline, &sign_pq(&env, &alice_sk, &msg_frz));

    let msg_rot_frz = client.preview_rotate_key_message(&3001, &alice_pk2, &4, &deadline);
    let alice_pk2_pop = sign_pq(&env, &alice_sk2, &client.preview_sub_pop_msg(&3001, &alice_pk2));
    assert_eq!(
        client.try_rotate_pq_key(&3001, &alice_pk2, &alice_pk2_pop, &4, &deadline, &sign_pq(&env, &alice_sk, &msg_rot_frz)),
        Err(Ok(VaultError::SubAccountFrozen))
    );

    // Unfreeze -> rotate key -> advance 25h -> withdraw with NEW ML-DSA-65 key!
    let msg_unfrz = client.preview_lockdown_message(&3001, &false, &4, &deadline);
    client.set_lockdown(&3001, &false, &4, &deadline, &sign_pq(&env, &alice_sk, &msg_unfrz));

    let msg_rot = client.preview_rotate_key_message(&3001, &alice_pk2, &5, &deadline);
    client.rotate_pq_key(&3001, &alice_pk2, &alice_pk2_pop, &5, &deadline, &sign_pq(&env, &alice_sk, &msg_rot));

    env.ledger().set_timestamp(1_800_000_000 + 90_000);
    let dl2 = 1_800_095_000u64;
    let msg_after = client.preview_withdraw_message(&3001, &xlm, &out, &150_000_000, &6, &dl2);
    assert_eq!(
        client.withdraw_pq(&3001, &xlm, &out, &150_000_000, &6, &dl2, &sign_pq(&env, &alice_sk2, &msg_after)),
        250_000_000
    );
    assert!(client.audit_solvency(&xlm).is_solvent);
    assert!(client.audit_solvency(&usdc).is_solvent);
}

#[test]
fn test_quantum_breach_scoped_ed25519_session_and_mldsa65_kill_switch() {
    let (env, vault_id, client, admin_sk, xlm, usdc, depositor) = setup_env();
    let (treasury_pk, treasury_sk) = gen_pq_keypair(&env);
    let (session_ed_pk, session_ed_sk) = gen_ed_keypair(&env, [77u8; 32]);
    let deadline = 1_800_003_600u64;
    let session_expiry = 1_800_010_000u64;

    // Namespace separation: managed registration MUST reject bit-63 derived range
    let bad_id = DERIVED_SUB_ID_FLAG | 42;
    let bad_label = String::from_str(&env, "Collision Attempt");
    let bad_pop = sign_pq(&env, &treasury_sk, &client.preview_register_self_msg(&bad_id, &bad_label, &treasury_pk));
    let bad_adm = sign_pq(&env, &admin_sk, &client.preview_register_managed_msg(&bad_id, &bad_label, &treasury_pk, &0, &deadline));
    assert_eq!(
        client.try_register_managed_sub(&bad_id, &bad_label, &treasury_pk, &bad_pop, &0, &deadline, &bad_adm),
        Err(Ok(VaultError::InvalidSubAccountId))
    );

    // Register Institutional Treasury #1001 and deposit 1,000 XLM + 500 USDC
    register_managed_helper(&env, &client, &admin_sk, 1001, "Institutional Treasury", &treasury_pk, &treasury_sk, 0, deadline);
    let treasury_w: MuxedAddress = MuxedAddress::new(vault_id, 1001);
    client.deposit_muxed(&depositor, &treasury_w, &xlm, &1_000_000_000);
    client.deposit_muxed(&depositor, &treasury_w, &usdc, &500_000_000);

    // Master ML-DSA-65 authorizes scoped Ed25519 operational key: XLM only, 50M/tx, 80M total
    let auth_msg = client.preview_auth_session_msg(
        &1001,
        &session_ed_pk,
        &xlm,
        &50_000_000,
        &80_000_000,
        &session_expiry,
        &0,
        &deadline,
    );
    let auth_sig = sign_pq(&env, &treasury_sk, &auth_msg);
    let sess = client.authorize_session_pq(
        &1001,
        &session_ed_pk,
        &xlm,
        &50_000_000,
        &80_000_000,
        &session_expiry,
        &0,
        &deadline,
        &auth_sig,
    );
    assert_eq!(sess.max_total, 80_000_000);
    assert!(!sess.revoked);

    // Legitimate operational spend of 40M XLM via Ed25519 succeeds (epoch = 1)
    assert_eq!(sess.epoch, 1);
    let vendor: MuxedAddress = Address::generate(&env).into();
    let spend1_msg = client.preview_session_spend_msg(&1001, &xlm, &vendor, &40_000_000, &1, &0, &deadline);
    let spend1_sig = sign_ed(&env, &session_ed_sk, &spend1_msg);
    assert_eq!(
        client.spend_session_ed25519(&1001, &xlm, &vendor, &40_000_000, &0, &deadline, &spend1_sig),
        960_000_000
    );

    // QUANTUM BREACH: Shor's algorithm extracts session_ed_sk!
    let attacker: MuxedAddress = Address::generate(&env).into();

    // Attack 1: Try to drain full 960M XLM -> BLOCKED by max_per_tx!
    let drain_msg = client.preview_session_spend_msg(&1001, &xlm, &attacker, &960_000_000, &1, &1, &deadline);
    assert_eq!(
        client.try_spend_session_ed25519(&1001, &xlm, &attacker, &960_000_000, &1, &deadline, &sign_ed(&env, &session_ed_sk, &drain_msg)),
        Err(Ok(VaultError::SessionLimitExceeded))
    );

    // Attack 2: Try 50M XLM (fits per-tx, exceeds 80M cumulative cap) -> BLOCKED!
    let over_cap_msg = client.preview_session_spend_msg(&1001, &xlm, &attacker, &50_000_000, &1, &1, &deadline);
    assert_eq!(
        client.try_spend_session_ed25519(&1001, &xlm, &attacker, &50_000_000, &1, &deadline, &sign_ed(&env, &session_ed_sk, &over_cap_msg)),
        Err(Ok(VaultError::SessionLimitExceeded))
    );

    // Attack 3: Try to steal USDC using XLM-scoped session -> BLOCKED!
    let wrong_tok_msg = client.preview_session_spend_msg(&1001, &usdc, &attacker, &10_000_000, &1, &1, &deadline);
    assert_eq!(
        client.try_spend_session_ed25519(&1001, &usdc, &attacker, &10_000_000, &1, &deadline, &sign_ed(&env, &session_ed_sk, &wrong_tok_msg)),
        Err(Ok(VaultError::SessionTokenMismatch))
    );

    // DEFENSE: 1-TX Master ML-DSA-65 Kill Switch revokes compromised Ed25519 key permanently!
    let rev_msg = client.preview_revoke_session_msg(&1001, &1, &deadline);
    client.revoke_session_pq(&1001, &1, &deadline, &sign_pq(&env, &treasury_sk, &rev_msg));

    // Attack 4: Even 1 stroop with stolen Ed25519 key -> PERMANENTLY REVOKED!
    let dust_msg = client.preview_session_spend_msg(&1001, &xlm, &attacker, &1, &1, &1, &deadline);
    assert_eq!(
        client.try_spend_session_ed25519(&1001, &xlm, &attacker, &1, &1, &deadline, &sign_ed(&env, &session_ed_sk, &dust_msg)),
        Err(Ok(VaultError::SessionRevoked))
    );

    // 96% of Treasury XLM + 100% of USDC remain completely intact and solvent!
    let stats = client.get_vault_stats();
    assert_eq!(stats.total_session_spends, 1);
    assert!(client.audit_solvency(&xlm).is_solvent);
    assert!(client.audit_solvency(&usdc).is_solvent);
}

#[test]
fn test_amortized_batch_pq_clearing_and_2of3_guardian_recovery() {
    let (env, vault_id, client, admin_sk, xlm, _usdc, depositor) = setup_env();
    let (treasury_pk, treasury_sk) = gen_pq_keypair(&env);
    let (r1_pk, r1_sk) = gen_pq_keypair(&env);
    let (r2_pk, r2_sk) = gen_pq_keypair(&env);
    let (r3_pk, r3_sk) = gen_pq_keypair(&env);
    let (g1_pk, g1_sk) = gen_pq_keypair(&env);
    let (g2_pk, g2_sk) = gen_pq_keypair(&env);
    let (g3_pk, _g3_sk) = gen_pq_keypair(&env);
    let (new_master_pk, new_master_sk) = gen_pq_keypair(&env);
    let deadline = 1_800_003_600u64;

    register_managed_helper(&env, &client, &admin_sk, 5001, "Payroll Treasury", &treasury_pk, &treasury_sk, 0, deadline);
    register_managed_helper(&env, &client, &admin_sk, 5002, "Desk Alpha", &r1_pk, &r1_sk, 1, deadline);
    register_managed_helper(&env, &client, &admin_sk, 5003, "Desk Beta", &r2_pk, &r2_sk, 2, deadline);
    register_managed_helper(&env, &client, &admin_sk, 5004, "Desk Gamma", &r3_pk, &r3_sk, 3, deadline);

    let w_treasury: MuxedAddress = MuxedAddress::new(vault_id.clone(), 5001);
    client.deposit_muxed(&depositor, &w_treasury, &xlm, &1_000_000_000);

    // 1. AMORTIZED BATCH PQ CLEARING: 1 single 3,309B ML-DSA-65 sig settles 3 sub-accounts atomically!
    let mut legs = soroban_sdk::Vec::new(&env);
    legs.push_back(BatchTransferLeg {
        to_muxed: MuxedAddress::new(vault_id.clone(), 5002),
        amount: 100_000_000,
    });
    legs.push_back(BatchTransferLeg {
        to_muxed: MuxedAddress::new(vault_id.clone(), 5003),
        amount: 200_000_000,
    });
    legs.push_back(BatchTransferLeg {
        to_muxed: MuxedAddress::new(vault_id.clone(), 5004),
        amount: 150_000_000,
    });

    let batch_msg = client.preview_batch_internal_msg(&5001, &xlm, &legs, &0, &deadline);
    let batch_sig = sign_pq(&env, &treasury_sk, &batch_msg);
    let rem_bal = client.batch_transfer_internal_pq(&5001, &xlm, &legs, &0, &deadline, &batch_sig);
    assert_eq!(rem_bal, 550_000_000);
    assert_eq!(client.get_sub_balance(&5002, &xlm), 100_000_000);
    assert_eq!(client.get_sub_balance(&5003, &xlm), 200_000_000);
    assert_eq!(client.get_sub_balance(&5004, &xlm), 150_000_000);
    assert_eq!(client.get_vault_stats().total_internal_clearings, 3);
    assert!(client.audit_solvency(&xlm).is_solvent);

    // 2. M-OF-N POST-QUANTUM GUARDIAN RECOVERY (2-of-3 ML-DSA-65 + 3600s Timelock)
    let h1: BytesN<32> = env.crypto().sha256(&g1_pk.clone().into()).into();
    let h2: BytesN<32> = env.crypto().sha256(&g2_pk.clone().into()).into();
    let h3: BytesN<32> = env.crypto().sha256(&g3_pk.clone().into()).into();

    let mut g_hashes = soroban_sdk::Vec::new(&env);
    g_hashes.push_back(h1);
    g_hashes.push_back(h2);
    g_hashes.push_back(h3);

    let set_g_msg = client.preview_set_guardians_msg(&5001, &g_hashes, &2, &3600, &1, &deadline);
    let cfg = client.set_guardians_pq(&5001, &g_hashes, &2, &3600, &1, &deadline, &sign_pq(&env, &treasury_sk, &set_g_msg));
    assert_eq!(cfg.threshold, 2);

    // Duplicate guardian approval MUST be rejected!
    let rec_msg = client.preview_init_recovery_msg(&5001, &new_master_pk, &2, &0, &deadline);
    let new_master_pop = sign_pq(&env, &new_master_sk, &client.preview_sub_pop_msg(&5001, &new_master_pk));
    let g1_sig = sign_pq(&env, &g1_sk, &rec_msg);
    let mut dup_apps = soroban_sdk::Vec::new(&env);
    dup_apps.push_back(GuardianApproval { guardian_pk: g1_pk.clone(), signature: g1_sig.clone() });
    dup_apps.push_back(GuardianApproval { guardian_pk: g1_pk.clone(), signature: g1_sig.clone() });
    assert_eq!(
        client.try_initiate_recovery_pq(&5001, &new_master_pk, &new_master_pop, &dup_apps, &deadline),
        Err(Ok(VaultError::DuplicateGuardianApproval))
    );

    // Valid 2-of-3 distinct ML-DSA-65 guardians initiate timelocked recovery
    let g2_sig = sign_pq(&env, &g2_sk, &rec_msg);
    let mut valid_apps = soroban_sdk::Vec::new(&env);
    valid_apps.push_back(GuardianApproval { guardian_pk: g1_pk, signature: g1_sig });
    valid_apps.push_back(GuardianApproval { guardian_pk: g2_pk, signature: g2_sig });
    let req = client.initiate_recovery_pq(&5001, &new_master_pk, &new_master_pop, &valid_apps, &deadline);
    assert_eq!(req.approvals_count, 2);
    assert_eq!(client.get_recovery_nonce(&5001), 1);

    // Executing before timelock elapses MUST fail
    assert_eq!(
        client.try_execute_recovery_pq(&5001),
        Err(Ok(VaultError::RecoveryTimelockNotElapsed))
    );

    // Advance ledger past 3600s timelock -> execute recovery -> new ML-DSA-65 key controls #5001!
    env.ledger().set_timestamp(1_800_000_000 + 3601);
    client.execute_recovery_pq(&5001);
    assert!(client.get_recovery(&5001).is_none());

    let out: MuxedAddress = Address::generate(&env).into();
    let dl2 = 1_800_010_000u64;
    let wd_msg = client.preview_withdraw_message(&5001, &xlm, &out, &50_000_000, &3, &dl2);
    assert_eq!(
        client.withdraw_pq(&5001, &xlm, &out, &50_000_000, &3, &dl2, &sign_pq(&env, &new_master_sk, &wd_msg)),
        500_000_000
    );
    assert!(client.audit_solvency(&xlm).is_solvent);
}

#[test]
fn test_key_rotation_clears_stale_pending_recovery() {
    let (env, _vault_id, client, admin_sk, _xlm, _usdc, _depositor) = setup_env();
    let (owner_pk, owner_sk) = gen_pq_keypair(&env);
    let (owner_pk2, owner_sk2) = gen_pq_keypair(&env);
    let (g1_pk, g1_sk) = gen_pq_keypair(&env);
    let (rogue_pk, rogue_sk) = gen_pq_keypair(&env);
    let deadline = 1_800_003_600u64;

    register_managed_helper(&env, &client, &admin_sk, 6001, "Veto Treasury", &owner_pk, &owner_sk, 0, deadline);
    let h1: BytesN<32> = env.crypto().sha256(&g1_pk.clone().into()).into();
    let mut gh = soroban_sdk::Vec::new(&env);
    gh.push_back(h1);
    let set_msg = client.preview_set_guardians_msg(&6001, &gh, &1, &3600, &0, &deadline);
    client.set_guardians_pq(&6001, &gh, &1, &3600, &0, &deadline, &sign_pq(&env, &owner_sk, &set_msg));

    // Guardian initiates recovery (recovery_nonce = 0 -> 1)
    let rec_msg = client.preview_init_recovery_msg(&6001, &rogue_pk, &1, &0, &deadline);
    let rogue_pop = sign_pq(&env, &rogue_sk, &client.preview_sub_pop_msg(&6001, &rogue_pk));
    let mut apps = soroban_sdk::Vec::new(&env);
    apps.push_back(GuardianApproval { guardian_pk: g1_pk, signature: sign_pq(&env, &g1_sk, &rec_msg) });
    client.initiate_recovery_pq(&6001, &rogue_pk, &rogue_pop, &apps, &deadline);
    assert!(client.get_recovery(&6001).is_some());

    // Owner rotates master PQ key -> Audit v2.1 Fix A MUST auto-clear stale recovery!
    let rot_msg = client.preview_rotate_key_message(&6001, &owner_pk2, &1, &deadline);
    let owner2_pop = sign_pq(&env, &owner_sk2, &client.preview_sub_pop_msg(&6001, &owner_pk2));
    client.rotate_pq_key(&6001, &owner_pk2, &owner2_pop, &1, &deadline, &sign_pq(&env, &owner_sk, &rot_msg));
    assert!(client.get_recovery(&6001).is_none());

    env.ledger().set_timestamp(1_800_000_000 + 4000);
    assert_eq!(client.try_execute_recovery_pq(&6001), Err(Ok(VaultError::RecoveryNotActive)));
}

#[test]
#[should_panic]
fn test_cross_session_epoch_replay_with_same_ed25519_key_panics() {
    let (env, vault_id, client, admin_sk, xlm, _usdc, depositor) = setup_env();
    let (owner_pk, owner_sk) = gen_pq_keypair(&env);
    let (ed_pk, ed_sk) = gen_ed_keypair(&env, [99u8; 32]);
    let deadline = 1_800_003_600u64;
    let expiry = 1_800_010_000u64;

    register_managed_helper(&env, &client, &admin_sk, 6002, "Epoch Vault", &owner_pk, &owner_sk, 0, deadline);
    client.deposit_muxed(&depositor, &MuxedAddress::new(vault_id, 6002), &xlm, &500_000_000);

    // Authorize session epoch 1
    let a1 = client.preview_auth_session_msg(&6002, &ed_pk, &xlm, &50_000_000, &100_000_000, &expiry, &0, &deadline);
    let s1 = client.authorize_session_pq(&6002, &ed_pk, &xlm, &50_000_000, &100_000_000, &expiry, &0, &deadline, &sign_pq(&env, &owner_sk, &a1));
    assert_eq!(s1.epoch, 1);

    // Sign a spend valid for epoch 1, nonce 0
    let dest: MuxedAddress = Address::generate(&env).into();
    let old_spend_msg = client.preview_session_spend_msg(&6002, &xlm, &dest, &10_000_000, &1, &0, &deadline);
    let old_sig = sign_ed(&env, &ed_sk, &old_spend_msg);

    // Owner re-authorizes the EXACT SAME ed_pk -> epoch increments to 2!
    let a2 = client.preview_auth_session_msg(&6002, &ed_pk, &xlm, &50_000_000, &100_000_000, &expiry, &1, &deadline);
    let s2 = client.authorize_session_pq(&6002, &ed_pk, &xlm, &50_000_000, &100_000_000, &expiry, &1, &deadline, &sign_pq(&env, &owner_sk, &a2));
    assert_eq!(s2.epoch, 2);

    // Audit v2.1 Fix B: Replaying old epoch-1 signature under epoch-2 MUST panic in ed25519_verify!
    client.spend_session_ed25519(&6002, &xlm, &dest, &10_000_000, &0, &deadline, &old_sig);
}

#[test]
fn test_v22_zero_timelock_rejected_and_rotate_pq_key_revokes_ed25519_session() {
    let (env, vault_id, client, admin_sk, xlm, _usdc, depositor) = setup_env();
    let (owner_pk, owner_sk) = gen_pq_keypair(&env);
    let (owner_pk2, owner_sk2) = gen_pq_keypair(&env);
    let (g1_pk, _g1_sk) = gen_pq_keypair(&env);
    let (ed_pk, ed_sk) = gen_ed_keypair(&env, [55u8; 32]);
    let deadline = 1_800_003_600u64;
    let expiry = 1_800_010_000u64;

    register_managed_helper(&env, &client, &admin_sk, 7001, "Hardened Vault", &owner_pk, &owner_sk, 0, deadline);
    client.deposit_muxed(&depositor, &MuxedAddress::new(vault_id, 7001), &xlm, &500_000_000);

    // QM-CRIT-1a: Zero / sub-60s guardian timelock MUST be rejected!
    let h1: BytesN<32> = env.crypto().sha256(&g1_pk.clone().into()).into();
    let mut gh = soroban_sdk::Vec::new(&env);
    gh.push_back(h1);
    let bad_tl_msg = client.preview_set_guardians_msg(&7001, &gh, &1, &0, &0, &deadline);
    assert_eq!(
        client.try_set_guardians_pq(&7001, &gh, &1, &0, &0, &deadline, &sign_pq(&env, &owner_sk, &bad_tl_msg)),
        Err(Ok(VaultError::InvalidGuardianConfig))
    );

    // Authorize Ed25519 operational session key
    let a1 = client.preview_auth_session_msg(&7001, &ed_pk, &xlm, &50_000_000, &100_000_000, &expiry, &0, &deadline);
    client.authorize_session_pq(&7001, &ed_pk, &xlm, &50_000_000, &100_000_000, &expiry, &0, &deadline, &sign_pq(&env, &owner_sk, &a1));

    // QM-CRIT-2: Rotating Master ML-DSA-65 key MUST auto-revoke the active Ed25519 session!
    let rot_msg = client.preview_rotate_key_message(&7001, &owner_pk2, &1, &deadline);
    let pop2 = sign_pq(&env, &owner_sk2, &client.preview_sub_pop_msg(&7001, &owner_pk2));
    client.rotate_pq_key(&7001, &owner_pk2, &pop2, &1, &deadline, &sign_pq(&env, &owner_sk, &rot_msg));

    let dest: MuxedAddress = Address::generate(&env).into();
    let spend_msg = client.preview_session_spend_msg(&7001, &xlm, &dest, &10_000_000, &1, &0, &deadline);
    assert_eq!(
        client.try_spend_session_ed25519(&7001, &xlm, &dest, &10_000_000, &0, &deadline, &sign_ed(&env, &ed_sk, &spend_msg)),
        Err(Ok(VaultError::SessionRevoked))
    );
}

#[test]
#[should_panic]
fn test_v22_recovery_replay_timelock_reset_dos_panics() {
    let (env, _vault_id, client, admin_sk, _xlm, _usdc, _depositor) = setup_env();
    let (owner_pk, owner_sk) = gen_pq_keypair(&env);
    let (g1_pk, g1_sk) = gen_pq_keypair(&env);
    let (new_pk, new_sk) = gen_pq_keypair(&env);
    let deadline = 1_800_003_600u64;

    register_managed_helper(&env, &client, &admin_sk, 7002, "Replay Guard", &owner_pk, &owner_sk, 0, deadline);
    let h1: BytesN<32> = env.crypto().sha256(&g1_pk.clone().into()).into();
    let mut gh = soroban_sdk::Vec::new(&env);
    gh.push_back(h1);
    let set_msg = client.preview_set_guardians_msg(&7002, &gh, &1, &3600, &0, &deadline);
    client.set_guardians_pq(&7002, &gh, &1, &3600, &0, &deadline, &sign_pq(&env, &owner_sk, &set_msg));

    let rec_msg = client.preview_init_recovery_msg(&7002, &new_pk, &1, &0, &deadline);
    let pop = sign_pq(&env, &new_sk, &client.preview_sub_pop_msg(&7002, &new_pk));
    let mut apps = soroban_sdk::Vec::new(&env);
    apps.push_back(GuardianApproval { guardian_pk: g1_pk, signature: sign_pq(&env, &g1_sk, &rec_msg) });

    // First initiation succeeds and increments recovery_nonce 0 -> 1
    client.initiate_recovery_pq(&7002, &new_pk, &pop, &apps, &deadline);
    assert_eq!(client.get_recovery_nonce(&7002), 1);

    // QM-CRIT-1b: Replaying the exact same guardian approval TX to reset executable_at MUST panic!
    client.initiate_recovery_pq(&7002, &new_pk, &pop, &apps, &deadline);
}

#[test]
#[should_panic]
fn test_v22_rotate_pq_key_forged_new_key_pop_panics() {
    let (env, _vault_id, client, admin_sk, _xlm, _usdc, _depositor) = setup_env();
    let (owner_pk, owner_sk) = gen_pq_keypair(&env);
    let (rogue_pk, _rogue_sk) = gen_pq_keypair(&env);
    let deadline = 1_800_003_600u64;

    register_managed_helper(&env, &client, &admin_sk, 7003, "PoP Guard", &owner_pk, &owner_sk, 0, deadline);
    let rot_msg = client.preview_rotate_key_message(&7003, &rogue_pk, &0, &deadline);
    let forged_pop = BytesN::from_array(&env, &[0x99u8; 3309]);
    // QM-CRIT-3: Forged PoP on replacement key MUST panic so sub-account can never be bricked!
    client.rotate_pq_key(&7003, &rogue_pk, &forged_pop, &0, &deadline, &sign_pq(&env, &owner_sk, &rot_msg));
}

#[test]
#[should_panic]
fn test_v30_nums_qday_canary_rejects_forged_sig() {
    let (env, _vault_id, client, _admin_sk, xlm, _usdc, _depositor) = setup_env();
    let whitehat = Address::generate(&env);
    let forged_sig = BytesN::from_array(&env, &[0x42u8; 64]);
    let status = client.get_qday_status(&xlm);
    assert_eq!(status.canary_pk.to_array(), NUMS_QDAY_CANARY_PK);
    assert!(!status.qday_active);
    client.prove_ed25519_broken(&xlm, &whitehat, &forged_sig);
}

#[test]
fn test_v30_proof_of_shor_global_circuit_breaker_pays_bounty_and_kills_all_ed25519_sessions() {
    let (env, vault_id, client, admin_sk, xlm, _usdc, depositor) = setup_env();
    let (owner_pk, owner_sk) = gen_pq_keypair(&env);
    let (ed_pk, ed_sk) = gen_ed_keypair(&env, [77u8; 32]);
    let (canary_pk, canary_sk) = gen_ed_keypair(&env, [88u8; 32]);
    let deadline = 1_800_003_600u64;
    let expiry = 1_800_010_000u64;

    register_managed_helper(&env, &client, &admin_sk, 8001, "QDay Treasury", &owner_pk, &owner_sk, 0, deadline);
    client.deposit_muxed(&depositor, &MuxedAddress::new(vault_id, 8001), &xlm, &500_000_000);
    client.fund_qday_bounty(&depositor, &xlm, &100_000_000);
    assert!(client.audit_solvency(&xlm).is_solvent);
    assert_eq!(client.audit_solvency(&xlm).total_accounted, 600_000_000);

    // Authorize an active Ed25519 hot session
    let a1 = client.preview_auth_session_msg(&8001, &ed_pk, &xlm, &50_000_000, &100_000_000, &expiry, &0, &deadline);
    client.authorize_session_pq(&8001, &ed_pk, &xlm, &50_000_000, &100_000_000, &expiry, &0, &deadline, &sign_pq(&env, &owner_sk, &a1));

    // Simulate Q-Day ECDLP break against canary_pk in test-only mode
    client.set_test_canary_pk(&canary_pk);
    let whitehat = Address::generate(&env);
    let qday_msg = client.preview_qday_proof_msg(&whitehat);
    let shor_sig = sign_ed(&env, &canary_sk, &qday_msg);
    let paid = client.prove_ed25519_broken(&xlm, &whitehat, &shor_sig);
    assert_eq!(paid, 100_000_000);

    let status = client.get_qday_status(&xlm);
    assert!(status.qday_active);
    assert_eq!(status.bounty_balance, 0);

    // Second Q-Day trigger refused
    assert_eq!(
        client.try_prove_ed25519_broken(&xlm, &whitehat, &shor_sig),
        Err(Ok(VaultError::QDayAlreadyTriggered))
    );

    // ALL Ed25519 session spends & new authorizations are globally killed!
    let dest: MuxedAddress = Address::generate(&env).into();
    let sp_msg = client.preview_session_spend_msg(&8001, &xlm, &dest, &10_000_000, &1, &0, &deadline);
    assert_eq!(
        client.try_spend_session_ed25519(&8001, &xlm, &dest, &10_000_000, &0, &deadline, &sign_ed(&env, &ed_sk, &sp_msg)),
        Err(Ok(VaultError::GlobalQDayActive))
    );
    let a2 = client.preview_auth_session_msg(&8001, &ed_pk, &xlm, &10_000_000, &20_000_000, &expiry, &1, &deadline);
    assert_eq!(
        client.try_authorize_session_pq(&8001, &ed_pk, &xlm, &10_000_000, &20_000_000, &expiry, &1, &deadline, &sign_pq(&env, &owner_sk, &a2)),
        Err(Ok(VaultError::GlobalQDayActive))
    );

    // Native CAP-87 ML-DSA-65 withdrawals continue working seamlessly during Q-Day!
    let w_msg = client.preview_withdraw_message(&8001, &xlm, &dest, &50_000_000, &1, &deadline);
    client.withdraw_pq(&8001, &xlm, &dest, &50_000_000, &1, &deadline, &sign_pq(&env, &owner_sk, &w_msg));
    let sol = client.audit_solvency(&xlm);
    assert!(sol.is_solvent);
    assert_eq!(sol.live_balance, sol.total_accounted);
    assert_eq!(sol.live_balance, 450_000_000);
}

#[test]
fn test_v30_published_key_honeypot_trap_kills_hot_session_and_preserves_funds() {
    let (env, vault_id, client, admin_sk, xlm, _usdc, depositor) = setup_env();
    let (owner_pk, owner_sk) = gen_pq_keypair(&env);
    let (hot_pk, hot_sk) = gen_ed_keypair(&env, [61u8; 32]);
    let (decoy_pk, decoy_sk) = gen_ed_keypair(&env, [62u8; 32]);
    let deadline = 1_800_003_600u64;
    let expiry = 1_800_010_000u64;

    register_managed_helper(&env, &client, &admin_sk, 9999, "Honeypot Vault", &owner_pk, &owner_sk, 0, deadline);
    client.deposit_muxed(&depositor, &MuxedAddress::new(vault_id, 9999), &xlm, &250_000_000);

    // Authorize hot session + arm published decoy honeypot key
    let a1 = client.preview_auth_session_msg(&9999, &hot_pk, &xlm, &20_000_000, &50_000_000, &expiry, &0, &deadline);
    client.authorize_session_pq(&9999, &hot_pk, &xlm, &20_000_000, &50_000_000, &expiry, &0, &deadline, &sign_pq(&env, &owner_sk, &a1));
    let arm_msg = client.preview_arm_honeypot_msg(&9999, &decoy_pk, &1, &deadline);
    client.arm_honeypot_pq(&9999, &decoy_pk, &1, &deadline, &sign_pq(&env, &owner_sk, &arm_msg));

    // Hacker steals/uses published decoy secret key -> TRAPPED ON-CHAIN!
    let tag = soroban_sdk::String::from_str(&env, "judge-live-heist");
    let trap_msg = client.preview_honeypot_trap_msg(&9999, &tag);
    let hp = client.trigger_honeypot_trap(&9999, &tag, &sign_ed(&env, &decoy_sk, &trap_msg));
    assert!(hp.tripped);
    assert_eq!(hp.trip_count, 1);

    // Active hot Ed25519 session was automatically killed by the honeypot trap!
    let dest: MuxedAddress = Address::generate(&env).into();
    let sp_msg = client.preview_session_spend_msg(&9999, &xlm, &dest, &5_000_000, &1, &0, &deadline);
    assert_eq!(
        client.try_spend_session_ed25519(&9999, &xlm, &dest, &5_000_000, &0, &deadline, &sign_ed(&env, &hot_sk, &sp_msg)),
        Err(Ok(VaultError::SessionRevoked))
    );

    // 100% of vault funds remain untouched & spendable ONLY by Master ML-DSA-65!
    assert_eq!(client.get_sub_balance(&9999, &xlm), 250_000_000);
    let w_msg = client.preview_withdraw_message(&9999, &xlm, &dest, &25_000_000, &2, &deadline);
    client.withdraw_pq(&9999, &xlm, &dest, &25_000_000, &2, &deadline, &sign_pq(&env, &owner_sk, &w_msg));
    assert_eq!(client.get_sub_balance(&9999, &xlm), 225_000_000);
}

#[test]
#[should_panic]
fn test_v30_honeypot_trap_rejects_forged_decoy_sig() {
    let (env, _vault_id, client, admin_sk, _xlm, _usdc, _depositor) = setup_env();
    let (owner_pk, owner_sk) = gen_pq_keypair(&env);
    let (decoy_pk, _decoy_sk) = gen_ed_keypair(&env, [63u8; 32]);
    let deadline = 1_800_003_600u64;

    register_managed_helper(&env, &client, &admin_sk, 9998, "Honeypot Forgery", &owner_pk, &owner_sk, 0, deadline);
    let arm_msg = client.preview_arm_honeypot_msg(&9998, &decoy_pk, &0, &deadline);
    client.arm_honeypot_pq(&9998, &decoy_pk, &0, &deadline, &sign_pq(&env, &owner_sk, &arm_msg));

    let tag = soroban_sdk::String::from_str(&env, "forger");
    let fake_sig = BytesN::from_array(&env, &[0x11u8; 64]);
    client.trigger_honeypot_trap(&9998, &tag, &fake_sig);
}

#[test]
fn test_v30_merkle_pq_clearing_claim_double_claim_tamper_and_expiry_reclaim() {
    let (env, vault_id, client, admin_sk, xlm, _usdc, depositor) = setup_env();
    let (owner_pk, owner_sk) = gen_pq_keypair(&env);
    let deadline = 1_800_003_600u64;
    let batch_expiry = 1_800_005_000u64;

    register_managed_helper(&env, &client, &admin_sk, 8100, "Payroll Treasury", &owner_pk, &owner_sk, 0, deadline);
    client.deposit_muxed(&depositor, &MuxedAddress::new(vault_id, 8100), &xlm, &400_000_000);

    // Build a 4-leaf domain-separated SHA-256 Merkle tree (same 0x00/0x01 math scales to 1,024+ leaves)
    let r0: MuxedAddress = Address::generate(&env).into();
    let r1: MuxedAddress = Address::generate(&env).into();
    let r2: MuxedAddress = Address::generate(&env).into();
    let r3: MuxedAddress = Address::generate(&env).into();
    let l0 = client.preview_merkle_leaf_hash(&1, &0, &r0, &25_000_000);
    let l1 = client.preview_merkle_leaf_hash(&1, &1, &r1, &25_000_000);
    let l2 = client.preview_merkle_leaf_hash(&1, &2, &r2, &25_000_000);
    let l3 = client.preview_merkle_leaf_hash(&1, &3, &r3, &25_000_000);

    let hash_pair = |a: &BytesN<32>, b: &BytesN<32>| -> BytesN<32> {
        let mut n = soroban_sdk::Bytes::new(&env);
        n.push_back(0x01);
        n.extend_from_slice(&a.to_array());
        n.extend_from_slice(&b.to_array());
        env.crypto().sha256(&n).into()
    };
    let n01 = hash_pair(&l0, &l1);
    let n23 = hash_pair(&l2, &l3);
    let root = hash_pair(&n01, &n23);

    // Commit entire batch with ONE single ML-DSA-65 signature!
    let c_msg = client.preview_merkle_batch_msg(&8100, &xlm, &root, &100_000_000, &4, &batch_expiry, &0, &deadline);
    let batch_id = client.commit_pq_merkle_batch(&8100, &xlm, &root, &100_000_000, &4, &batch_expiry, &0, &deadline, &sign_pq(&env, &owner_sk, &c_msg));
    assert_eq!(batch_id, 1);
    assert_eq!(client.get_sub_balance(&8100, &xlm), 300_000_000);
    assert!(client.audit_solvency(&xlm).is_solvent);

    // Leaf #1 claims permissionlessly with pure Grover-safe SHA-256 proof (ZERO ML-DSA-65 sig!)
    let mut proof1 = soroban_sdk::Vec::new(&env);
    proof1.push_back(l0.clone());
    proof1.push_back(n23.clone());
    let rem = client.claim_pq_merkle_leaf(&1, &1, &r1, &25_000_000, &proof1);
    assert_eq!(rem, 75_000_000);
    assert!(client.is_merkle_leaf_claimed(&1, &1));
    assert!(!client.is_merkle_leaf_claimed(&1, &0));

    // Double-claim on leaf #1 MUST be refused by u128 bitmap!
    assert_eq!(
        client.try_claim_pq_merkle_leaf(&1, &1, &r1, &25_000_000, &proof1),
        Err(Ok(VaultError::MerkleLeafAlreadyClaimed))
    );

    // Tampered amount on leaf #0 MUST be refused!
    let mut proof0 = soroban_sdk::Vec::new(&env);
    proof0.push_back(l1.clone());
    proof0.push_back(n23.clone());
    assert_eq!(
        client.try_claim_pq_merkle_leaf(&1, &0, &r0, &25_000_001, &proof0),
        Err(Ok(VaultError::InvalidMerkleProof))
    );

    // Reclaim before expiry MUST be refused!
    assert_eq!(
        client.try_reclaim_expired_merkle_batch(&1),
        Err(Ok(VaultError::MerkleBatchNotExpired))
    );

    // Advance ledger past batch_expiry -> reclaim returns exact 75_000_000 to treasury, 0 drift!
    env.ledger().with_mut(|li| {
        li.timestamp = batch_expiry + 10;
    });
    let reclaimed = client.reclaim_expired_merkle_batch(&1);
    assert_eq!(reclaimed, 75_000_000);
    assert_eq!(client.get_sub_balance(&8100, &xlm), 375_000_000);
    assert_eq!(client.try_reclaim_expired_merkle_batch(&1), Err(Ok(VaultError::MerkleBatchExpired)));
    assert_eq!(client.try_claim_pq_merkle_leaf(&1, &0, &r0, &25_000_000, &proof0), Err(Ok(VaultError::MerkleBatchExpired)));

    let sol = client.audit_solvency(&xlm);
    assert!(sol.is_solvent);
    assert_eq!(sol.live_balance, sol.total_accounted);
    assert_eq!(sol.live_balance, 375_000_000);
}

#[test]
fn test_v40_dual_curve_p256_shor_canary_and_solvency() {
    use p256::ecdsa::{signature::hazmat::PrehashSigner, Signature as P256Sig, SigningKey as P256Sk};

    let (env, _vault_id, client, _admin_sk, xlm, _usdc, depositor) = setup_env();
    let whitehat = Address::generate(&env);

    // Fund 15 XLM into the Dual-Curve Proof-of-Shor Bounty Pool
    let bounty_after_fund = client.fund_qday_bounty(&depositor, &xlm, &150_000_000);
    assert_eq!(bounty_after_fund, 150_000_000);

    // Verify default NUMS P-256 point starts with uncompressed 0x04 prefix & both curves inactive
    let st0 = client.get_qday_status(&xlm);
    assert_eq!(st0.p256_canary_pk.to_array()[0], 0x04);
    assert!(!st0.qday_active);
    assert!(!st0.p256_qday_active);
    assert!(!st0.any_curve_broken);
    assert!(!client.is_qday_active());
    assert!(!client.is_ed25519_qday_active());
    assert!(!client.is_p256_qday_active());

    // Bind test P-256 key to simulate a CRQC breaking NIST P-256 (Passkeys) BEFORE Ed25519!
    let p256_sk = P256Sk::from_slice(&[0x42u8; 32]).expect("p256 sk");
    let uncompressed = p256_sk.verifying_key().to_encoded_point(false);
    let mut pk_arr = [0u8; 65];
    pk_arr.copy_from_slice(uncompressed.as_bytes());
    client.set_test_p256_canary_pk(&BytesN::from_array(&env, &pk_arr));

    let msg_hash = client.preview_p256_qday_proof_hash(&whitehat);
    let sig: P256Sig = p256_sk
        .sign_prehash(&msg_hash.to_array())
        .expect("sign p256");
    let norm = sig.normalize_s().unwrap_or(sig);
    let mut sig_arr = [0u8; 64];
    sig_arr.copy_from_slice(&norm.to_bytes());

    let paid = client.prove_secp256r1_broken(&xlm, &whitehat, &BytesN::from_array(&env, &sig_arr));
    assert_eq!(paid, 150_000_000);

    // Independent dual-curve tracking: P-256 is broken, Ed25519 is still intact, global Q-Day is ACTIVE!
    assert!(!client.is_ed25519_qday_active());
    assert!(client.is_p256_qday_active());
    assert!(client.is_qday_active());

    let st1 = client.get_qday_status(&xlm);
    assert!(!st1.qday_active);
    assert!(st1.p256_qday_active);
    assert!(st1.any_curve_broken);
    assert_eq!(st1.bounty_balance, 0);

    // Replay of P-256 Shor proof MUST be rejected
    assert_eq!(
        client.try_prove_secp256r1_broken(&xlm, &whitehat, &BytesN::from_array(&env, &sig_arr)),
        Err(Ok(VaultError::QDayAlreadyTriggered))
    );

    // Exact 0-stroop solvency preserved after bounty payout
    let sol = client.audit_solvency(&xlm);
    assert!(sol.is_solvent);
    assert_eq!(sol.live_balance, sol.total_accounted);
}

#[test]
#[should_panic]
fn test_v40_forged_p256_shor_proof_panics() {
    let (env, _vault_id, client, _admin_sk, xlm, _usdc, _depositor) = setup_env();
    let attacker = Address::generate(&env);
    let fake_sig = BytesN::from_array(&env, &[0x22u8; 64]);
    client.prove_secp256r1_broken(&xlm, &attacker, &fake_sig);
}
