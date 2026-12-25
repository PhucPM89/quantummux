#![cfg(test)]

use super::*;
use ed25519_dalek::{Signer as EdSigner, SigningKey};
use fips204::ml_dsa_65;
use fips204::traits::{SerDes, Signer as PqSigner};
use p256::ecdsa::{signature::hazmat::PrehashSigner, Signature as P256Sig, SigningKey as P256Sk};
use soroban_sdk::{
    auth::{ContractContext, CreateContractHostFnContext},
    contract, contractimpl,
    testutils::Address as _,
    vec, Address, BytesN, Env, IntoVal, Symbol,
};

#[contract]
struct MockQDayCanary;

#[contractimpl]
impl MockQDayCanary {
    pub fn set_active(env: Env, active: bool) {
        env.storage().instance().set(&Symbol::new(&env, "qday"), &active);
    }

    pub fn is_qday_active(env: Env) -> bool {
        env.storage()
            .instance()
            .get(&Symbol::new(&env, "qday"))
            .unwrap_or(false)
    }
}

fn gen_pq(env: &Env) -> (BytesN<1952>, ml_dsa_65::PrivateKey) {
    let (pk, sk) = ml_dsa_65::try_keygen().expect("ml-dsa-65 keygen");
    (BytesN::from_array(env, &pk.into_bytes()), sk)
}

fn gen_p256(env: &Env, seed: [u8; 32]) -> (BytesN<65>, P256Sk) {
    let sk = P256Sk::from_slice(&seed).expect("p256 sk");
    let uncompressed = sk.verifying_key().to_encoded_point(false);
    let mut arr = [0u8; 65];
    arr.copy_from_slice(uncompressed.as_bytes());
    (BytesN::from_array(env, &arr), sk)
}

fn sign_p256_prehash(env: &Env, sk: &P256Sk, digest32: &[u8; 32]) -> BytesN<64> {
    let sig: P256Sig = sk.sign_prehash(digest32).expect("p256 sign");
    let norm = sig.normalize_s().unwrap_or(sig);
    let mut arr = [0u8; 64];
    arr.copy_from_slice(&norm.to_bytes());
    BytesN::from_array(env, &arr)
}

#[test]
fn test_01_pq_only_hybrid_and_freeze_enforcement() {
    let env = Env::default();
    env.mock_all_auths();
    let (pq_pk, pq_sk) = gen_pq(&env);
    let ed_sk = SigningKey::from_bytes(&[7u8; 32]);
    let ed_pk = BytesN::from_array(&env, &ed_sk.verifying_key().to_bytes());

    let account = env.register(
        PqAccount,
        (AuthMode::HybridEd25519AndPq, pq_pk.clone(), Some(ed_pk), false),
    );
    let client = PqAccountClient::new(&env, &account);

    let payload = BytesN::from_array(&env, &[0xAB; 32]);
    let pq_sig = BytesN::from_array(
        &env,
        &pq_sk
            .try_sign(&payload.to_array(), PQ_ACCOUNT_CONTEXT)
            .expect("sign pq"),
    );
    let ed_sig = BytesN::from_array(&env, &ed_sk.sign(&payload.to_array()).to_bytes());

    let outbound_ctx = vec![
        &env,
        Context::Contract(ContractContext {
            contract: Address::generate(&env),
            fn_name: Symbol::new(&env, "transfer"),
            args: vec![&env, 100_i128.into_val(&env)],
        }),
    ];

    let missing_ed = PqAuthProof {
        pq_signature: Some(pq_sig.clone()),
        ed25519_signature: None,
        passkey_p256_sig: None,
    };
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, missing_ed.into_val(&env), &outbound_ctx),
        Err(Ok(AccountError::MissingEd25519Signature))
    );

    let full_proof = PqAuthProof {
        pq_signature: Some(pq_sig.clone()),
        ed25519_signature: Some(ed_sig),
        passkey_p256_sig: None,
    };
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, full_proof.clone().into_val(&env), &outbound_ctx),
        Ok(())
    );

    // Freeze blocks outbound AND self update_keys, allows set_frozen(false)
    client.set_frozen(&true);
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, full_proof.clone().into_val(&env), &outbound_ctx),
        Err(Ok(AccountError::AccountFrozen))
    );
    let self_update = vec![
        &env,
        Context::Contract(ContractContext {
            contract: account.clone(),
            fn_name: Symbol::new(&env, "update_keys"),
            args: vec![&env],
        }),
    ];
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, full_proof.clone().into_val(&env), &self_update),
        Err(Ok(AccountError::AccountFrozen))
    );
    let self_unfreeze = vec![
        &env,
        Context::Contract(ContractContext {
            contract: account.clone(),
            fn_name: Symbol::new(&env, "set_frozen"),
            args: vec![&env, false.into_val(&env)],
        }),
    ];
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, full_proof.clone().into_val(&env), &self_unfreeze),
        Ok(())
    );

    client.set_frozen(&false);
    let deploy_ctx = vec![
        &env,
        Context::CreateContractHostFn(CreateContractHostFnContext {
            executable: soroban_sdk::auth::ContractExecutable::Wasm(BytesN::from_array(&env, &[1; 32])),
            salt: BytesN::from_array(&env, &[2; 32]),
        }),
    ];
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, full_proof.into_val(&env), &deploy_ctx),
        Err(Ok(AccountError::ContractDeploymentNotAllowed))
    );

    // PqOnly mode
    let pq_only = env.register(PqAccount, (AuthMode::PqOnly, pq_pk, Option::<BytesN<32>>::None, false));
    let pq_only_proof = PqAuthProof {
        pq_signature: Some(pq_sig),
        ed25519_signature: None,
        passkey_p256_sig: None,
    };
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&pq_only, &payload, pq_only_proof.into_val(&env), &outbound_ctx),
        Ok(())
    );
}

#[test]
fn test_02_v3_autonomous_qday_canary_kills_passkey_and_upgrades_to_pure_ml_dsa_65() {
    let env = Env::default();
    env.mock_all_auths();
    let (pq_pk, pq_sk) = gen_pq(&env);
    let (p256_pk, p256_sk) = gen_p256(&env, [0x44u8; 32]);
    let canary_id = env.register(MockQDayCanary, ());
    let canary = MockQDayCanaryClient::new(&env, &canary_id);

    let account = env.register(
        PqAccount,
        (AuthMode::PqOnly, pq_pk, Option::<BytesN<32>>::None, false),
    );
    let client = PqAccountClient::new(&env, &account);
    client.bind_qday_canary(&canary_id, &Some(p256_pk), &true);
    assert!(!client.is_qday_lockdown_active());

    let payload = BytesN::from_array(&env, &[0x55; 32]);
    let p256_sig = sign_p256_prehash(&env, &p256_sk, &payload.to_array());
    let pq_sig = BytesN::from_array(
        &env,
        &pq_sk.try_sign(&payload.to_array(), PQ_ACCOUNT_CONTEXT).expect("pq sign"),
    );

    let outbound_ctx = vec![
        &env,
        Context::Contract(ContractContext {
            contract: Address::generate(&env),
            fn_name: Symbol::new(&env, "swap"),
            args: vec![&env],
        }),
    ];
    let passkey_proof = PqAuthProof {
        pq_signature: None,
        ed25519_signature: None,
        passkey_p256_sig: Some(p256_sig),
    };
    let pq_proof = PqAuthProof {
        pq_signature: Some(pq_sig),
        ed25519_signature: None,
        passkey_p256_sig: None,
    };

    // 1. Pre-Q-Day: 1-tap Hardware Passkey works for everyday outbound DeFi!
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, passkey_proof.clone().into_val(&env), &outbound_ctx),
        Ok(())
    );

    // 2. Pre-Q-Day: Passkey CANNOT execute self-admin (`update_keys` / `set_frozen`)!
    let self_admin_ctx = vec![
        &env,
        Context::Contract(ContractContext {
            contract: account.clone(),
            fn_name: Symbol::new(&env, "update_keys"),
            args: vec![&env],
        }),
    ];
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, passkey_proof.clone().into_val(&env), &self_admin_ctx),
        Err(Ok(AccountError::PasskeyCannotAdminSelf))
    );

    // 3. Q-DAY TRIGGERS ON QUANTUMMUX NUMS CANARY!
    canary.set_active(&true);
    assert!(client.is_qday_lockdown_active());

    // 4. Instantly, with ZERO user migration TX, Passkey fast-path is KILLED!
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, passkey_proof.into_val(&env), &outbound_ctx),
        Err(Ok(AccountError::PasskeyKilledByQDay))
    );

    // 5. Pure NIST FIPS-204 ML-DSA-65 STILL SUCCEEDS seamlessly on Q-Day!
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, pq_proof.into_val(&env), &outbound_ctx),
        Ok(())
    );
}

#[test]
fn test_03_v3_hybrid_mode_auto_drops_broken_ed25519_on_qday() {
    let env = Env::default();
    env.mock_all_auths();
    let (pq_pk, pq_sk) = gen_pq(&env);
    let ed_sk = SigningKey::from_bytes(&[12u8; 32]);
    let ed_pk = BytesN::from_array(&env, &ed_sk.verifying_key().to_bytes());
    let canary_id = env.register(MockQDayCanary, ());
    let canary = MockQDayCanaryClient::new(&env, &canary_id);

    let account = env.register(
        PqAccount,
        (AuthMode::HybridEd25519AndPq, pq_pk, Some(ed_pk), false),
    );
    let client = PqAccountClient::new(&env, &account);
    client.bind_qday_canary(&canary_id, &None, &false);

    let payload = BytesN::from_array(&env, &[0x66; 32]);
    let pq_sig = BytesN::from_array(
        &env,
        &pq_sk.try_sign(&payload.to_array(), PQ_ACCOUNT_CONTEXT).expect("pq sign"),
    );
    let pq_only_proof = PqAuthProof {
        pq_signature: Some(pq_sig),
        ed25519_signature: None,
        passkey_p256_sig: None,
    };
    let ctx = vec![&env];

    // Pre-Q-Day: missing Ed25519 rejected
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, pq_only_proof.clone().into_val(&env), &ctx),
        Err(Ok(AccountError::MissingEd25519Signature))
    );
    // On Q-Day: Hybrid autonomously upgrades to pure ML-DSA-65 so user isn't forced to sign broken Ed25519!
    canary.set_active(&true);
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, pq_only_proof.into_val(&env), &ctx),
        Ok(())
    );
}

#[test]
fn test_04_v3_rejects_forged_passkey_and_bad_prefix() {
    let env = Env::default();
    env.mock_all_auths();
    let (pq_pk, _) = gen_pq(&env);
    let (p256_pk, _) = gen_p256(&env, [0x22u8; 32]);
    let (_, wrong_sk) = gen_p256(&env, [0x99u8; 32]);
    let canary_id = env.register(MockQDayCanary, ());

    let account = env.register(PqAccount, (AuthMode::PqOnly, pq_pk, Option::<BytesN<32>>::None, false));
    let client = PqAccountClient::new(&env, &account);

    // Invalid prefix rejected
    assert_eq!(
        client.try_bind_qday_canary(&canary_id, &Some(BytesN::from_array(&env, &[0x02u8; 65])), &true),
        Err(Ok(AccountError::InvalidPasskeyPubkey))
    );

    client.bind_qday_canary(&canary_id, &Some(p256_pk), &true);
    let payload = BytesN::from_array(&env, &[0x77; 32]);
    let bad_proof = PqAuthProof {
        pq_signature: None,
        ed25519_signature: None,
        passkey_p256_sig: Some(sign_p256_prehash(&env, &wrong_sk, &payload.to_array())),
    };
    let outbound = vec![
        &env,
        Context::Contract(ContractContext {
            contract: Address::generate(&env),
            fn_name: Symbol::new(&env, "transfer"),
            args: vec![&env],
        }),
    ];
    let res = env.try_invoke_contract_check_auth::<AccountError>(&account, &payload, bad_proof.into_val(&env), &outbound);
    assert!(res.is_err());
}

#[test]
fn test_05_update_keys_pop_prevents_bricking() {
    let env = Env::default();
    env.mock_all_auths();
    let (pq_pk1, _) = gen_pq(&env);
    let (pq_pk2, pq_sk2) = gen_pq(&env);

    let account = env.register(PqAccount, (AuthMode::PqOnly, pq_pk1, Option::<BytesN<32>>::None, false));
    let client = PqAccountClient::new(&env, &account);

    let pop_msg = client.preview_update_pop_msg(&pq_pk2);
    let mut raw = [0u8; 256];
    let len = pop_msg.len() as usize;
    pop_msg.copy_into_slice(&mut raw[..len]);
    let pop_sig = BytesN::from_array(
        &env,
        &pq_sk2.try_sign(&raw[..len], PQ_ACCOUNT_CONTEXT).expect("pop sign"),
    );

    client.update_keys(&AuthMode::PqOnly, &pq_pk2, &pop_sig, &None, &None);
    assert_eq!(client.get_state().pq_pk, pq_pk2);
}
