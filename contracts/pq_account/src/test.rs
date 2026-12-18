#![cfg(test)]

use super::*;
use ed25519_dalek::{Signer as EdSigner, SigningKey};
use fips204::ml_dsa_65;
use fips204::traits::{SerDes, Signer as PqSigner};
use soroban_sdk::{
    auth::{ContractContext, CreateContractHostFnContext},
    testutils::Address as _,
    vec, Address, BytesN, Env, IntoVal, Symbol,
};

fn gen_pq(env: &Env) -> (BytesN<1952>, ml_dsa_65::PrivateKey) {
    let (pk, sk) = ml_dsa_65::try_keygen().expect("ml-dsa-65 keygen");
    (BytesN::from_array(env, &pk.into_bytes()), sk)
}

#[test]
fn test_pq_only_hybrid_and_freeze_enforcement() {
    let env = Env::default();
    env.mock_all_auths();
    let (pq_pk, pq_sk) = gen_pq(&env);
    let ed_sk = SigningKey::from_bytes(&[7u8; 32]);
    let ed_pk = BytesN::from_array(&env, &ed_sk.verifying_key().to_bytes());

    // 1. Hybrid Mode (requires BOTH Ed25519 + NIST FIPS-204 ML-DSA-65)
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

    // Missing Ed25519 signature in Hybrid mode -> MUST return MissingEd25519Signature
    let missing_ed = PqAuthProof {
        pq_signature: pq_sig.clone(),
        ed25519_signature: None,
    };
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(
            &account,
            &payload,
            missing_ed.into_val(&env),
            &outbound_ctx,
        ),
        Err(Ok(AccountError::MissingEd25519Signature))
    );

    // Both valid ML-DSA-65 + Ed25519 -> SUCCEEDS (and strictly read-only in __check_auth)!
    let full_proof = PqAuthProof {
        pq_signature: pq_sig.clone(),
        ed25519_signature: Some(ed_sig),
    };
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(
            &account,
            &payload,
            full_proof.clone().into_val(&env),
            &outbound_ctx,
        ),
        Ok(())
    );

    // Audit Fix #6: Freeze account -> blocks BOTH outbound transfer AND self `update_keys`,
    // while STILL permitting self `set_frozen(false)` recovery!
    client.set_frozen(&true);
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(
            &account,
            &payload,
            full_proof.clone().into_val(&env),
            &outbound_ctx,
        ),
        Err(Ok(AccountError::AccountFrozen))
    );

    let self_update_keys_ctx = vec![
        &env,
        Context::Contract(ContractContext {
            contract: account.clone(),
            fn_name: Symbol::new(&env, "update_keys"),
            args: vec![&env],
        }),
    ];
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(
            &account,
            &payload,
            full_proof.clone().into_val(&env),
            &self_update_keys_ctx,
        ),
        Err(Ok(AccountError::AccountFrozen))
    );

    let self_unfreeze_ctx = vec![
        &env,
        Context::Contract(ContractContext {
            contract: account.clone(),
            fn_name: Symbol::new(&env, "set_frozen"),
            args: vec![&env, false.into_val(&env)],
        }),
    ];
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(
            &account,
            &payload,
            full_proof.clone().into_val(&env),
            &self_unfreeze_ctx,
        ),
        Ok(())
    );

    // Unfreeze and check unauthorized contract deploy context -> BLOCKED
    client.set_frozen(&false);
    let deploy_ctx = vec![
        &env,
        Context::CreateContractHostFn(CreateContractHostFnContext {
            executable: soroban_sdk::auth::ContractExecutable::Wasm(BytesN::from_array(
                &env, &[1; 32],
            )),
            salt: BytesN::from_array(&env, &[2; 32]),
        }),
    ];
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(
            &account,
            &payload,
            full_proof.into_val(&env),
            &deploy_ctx,
        ),
        Err(Ok(AccountError::ContractDeploymentNotAllowed))
    );

    // 2. PqOnly Mode (zero Ed25519 dependency — pure post-quantum!)
    let pq_only = env.register(
        PqAccount,
        (AuthMode::PqOnly, pq_pk, Option::<BytesN<32>>::None, false),
    );
    let pq_only_proof = PqAuthProof {
        pq_signature: pq_sig,
        ed25519_signature: None,
    };
    assert_eq!(
        env.try_invoke_contract_check_auth::<AccountError>(
            &pq_only,
            &payload,
            pq_only_proof.into_val(&env),
            &outbound_ctx,
        ),
        Ok(())
    );

    // 3. Audit v2.2 (QM-CRIT-3): update_keys succeeds with valid ML-DSA-65 PoP on replacement key
    let (new_pq_pk, new_pq_sk) = gen_pq(&env);
    let pq_only_client = PqAccountClient::new(&env, &pq_only);
    let pop_msg = pq_only_client.preview_update_pop_msg(&new_pq_pk);
    let mut pop_raw = [0u8; 256];
    let pop_len = pop_msg.len() as usize;
    pop_msg.copy_into_slice(&mut pop_raw[..pop_len]);
    let pop_sig = BytesN::from_array(
        &env,
        &new_pq_sk
            .try_sign(&pop_raw[..pop_len], PQ_ACCOUNT_CONTEXT)
            .expect("sign pop"),
    );
    pq_only_client.update_keys(&AuthMode::PqOnly, &new_pq_pk, &pop_sig, &None, &None);
    assert_eq!(pq_only_client.get_state().pq_pk, new_pq_pk);

    // 4. Audit v2.3 (QM-R3-HIGH-1): Rotating to HybridEd25519AndPq requires BOTH ML-DSA-65 PoP AND Ed25519 PoP!
    let new_ed_sk = SigningKey::from_bytes(&[88u8; 32]);
    let new_ed_pk = BytesN::from_array(&env, &new_ed_sk.verifying_key().to_bytes());
    let ed_pop_sig = BytesN::from_array(&env, &new_ed_sk.sign(&pop_raw[..pop_len]).to_bytes());
    assert_eq!(
        pq_only_client.try_update_keys(&AuthMode::HybridEd25519AndPq, &new_pq_pk, &pop_sig, &Some(new_ed_pk.clone()), &None),
        Err(Ok(AccountError::MissingEd25519Signature))
    );
    pq_only_client.update_keys(&AuthMode::HybridEd25519AndPq, &new_pq_pk, &pop_sig, &Some(new_ed_pk.clone()), &Some(ed_pop_sig));
    assert_eq!(pq_only_client.get_state().mode, AuthMode::HybridEd25519AndPq);
}

#[test]
#[should_panic]
fn test_pq_account_update_keys_forged_pop_panics() {
    let env = Env::default();
    env.mock_all_auths();
    let (pq_pk, _pq_sk) = gen_pq(&env);
    let (rogue_pk, _rogue_sk) = gen_pq(&env);
    let account = env.register(
        PqAccount,
        (AuthMode::PqOnly, pq_pk, Option::<BytesN<32>>::None, false),
    );
    let client = PqAccountClient::new(&env, &account);
    let forged_pop = BytesN::from_array(&env, &[0x42; 3309]);
    client.update_keys(&AuthMode::PqOnly, &rogue_pk, &forged_pop, &None, &None);
}
