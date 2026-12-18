#![no_std]

use soroban_sdk::{
    auth::{Context, CustomAccountInterface},
    contract, contracterror, contractevent, contractimpl, contracttype,
    crypto::Hash,
    xdr::ToXdr,
    Bytes, BytesN, Env, Symbol, Vec,
};

pub const PQ_ACCOUNT_CONTEXT: &[u8] = b"QuantumMux:PqAccount:v1";

const INSTANCE_TTL_THRESHOLD: u32 = 17_280;
const INSTANCE_TTL_BUMP: u32 = 518_400;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum AccountError {
    NotInitialized = 1,
    MissingEd25519Signature = 2,
    ContractDeploymentNotAllowed = 3,
    AccountFrozen = 4,
    InvalidConfig = 5,
}

#[contracttype]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
pub enum AuthMode {
    /// Verifies strictly NIST FIPS-204 ML-DSA-65 (100% immune to Shor's algorithm).
    PqOnly = 0,
    /// Requires BOTH classic Ed25519 AND NIST FIPS-204 ML-DSA-65 (defense-in-depth).
    HybridEd25519AndPq = 1,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PqAuthProof {
    pub pq_signature: BytesN<3309>,
    pub ed25519_signature: Option<BytesN<64>>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct AccountState {
    pub mode: AuthMode,
    pub pq_pk: BytesN<1952>,
    pub ed25519_pk: Option<BytesN<32>>,
    pub allow_contract_deploy: bool,
    pub frozen: bool,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    State,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PqAccountUpdated {
    pub mode: AuthMode,
    pub frozen: bool,
}

fn bump_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_BUMP);
}

fn build_update_pop_msg(env: &Env, new_pq_pk: &BytesN<1952>) -> Bytes {
    let mut msg = Bytes::from_slice(env, b"QMUX:PQACCT:V2:POP:");
    msg.extend_from_slice(&env.ledger().network_id().to_array());
    let addr_xdr = env.current_contract_address().to_xdr(env);
    msg.extend_from_slice(&(addr_xdr.len()).to_be_bytes());
    msg.append(&addr_xdr);
    let pk_hash = env.crypto().sha256(&new_pq_pk.clone().into());
    msg.extend_from_slice(&pk_hash.to_array());
    msg
}

#[contract]
pub struct PqAccount;

#[contractimpl]
impl PqAccount {
    /// Initializes a reusable Protocol 30 CAP-87 Post-Quantum Smart Account.
    /// In `HybridEd25519AndPq` mode, `ed25519_pk` must be `Some(...)`.
    pub fn __constructor(
        env: Env,
        mode: AuthMode,
        pq_pk: BytesN<1952>,
        ed25519_pk: Option<BytesN<32>>,
        allow_contract_deploy: bool,
    ) {
        if mode == AuthMode::HybridEd25519AndPq && ed25519_pk.is_none() {
            panic!("hybrid mode requires an ed25519 public key");
        }
        let state = AccountState {
            mode,
            pq_pk,
            ed25519_pk,
            allow_contract_deploy,
            frozen: false,
        };
        env.storage().instance().set(&DataKey::State, &state);
        bump_instance(&env);
    }

    pub fn get_state(env: Env) -> Result<AccountState, AccountError> {
        env.storage()
            .instance()
            .get(&DataKey::State)
            .ok_or(AccountError::NotInitialized)
    }

    pub fn preview_update_pop_msg(env: Env, new_pq_pk: BytesN<1952>) -> Bytes {
        build_update_pop_msg(&env, &new_pq_pk)
    }

    /// Rotates keys or upgrades from Hybrid -> PqOnly mode. Authorized via `__check_auth`
    /// AND verified by ML-DSA-65 Proof-of-Possession (`new_pq_pop_sig`) under `new_pq_pk`,
    /// PLUS Ed25519 Proof-of-Possession (`new_ed25519_pop_sig`) when `new_mode == HybridEd25519AndPq`,
    /// so a corrupted PQ OR Ed25519 key can NEVER permanently brick the smart account.
    /// Blocked while account is frozen (must unfreeze via `set_frozen(false)` first).
    pub fn update_keys(
        env: Env,
        new_mode: AuthMode,
        new_pq_pk: BytesN<1952>,
        new_pq_pop_sig: BytesN<3309>,
        new_ed25519_pk: Option<BytesN<32>>,
        new_ed25519_pop_sig: Option<BytesN<64>>,
    ) -> Result<(), AccountError> {
        env.current_contract_address().require_auth();
        bump_instance(&env);
        if new_mode == AuthMode::HybridEd25519AndPq && new_ed25519_pk.is_none() {
            return Err(AccountError::InvalidConfig);
        }
        let mut state: AccountState = env
            .storage()
            .instance()
            .get(&DataKey::State)
            .ok_or(AccountError::NotInitialized)?;
        if state.frozen {
            return Err(AccountError::AccountFrozen);
        }

        // Audit v2.2 Fix (QM-CRIT-3): Mandatory domain-separated ML-DSA-65 Proof-of-Possession.
        let pop_msg = build_update_pop_msg(&env, &new_pq_pk);
        let ctx = Bytes::from_slice(&env, PQ_ACCOUNT_CONTEXT);
        env.crypto()
            .ml_dsa_65_verify(&new_pq_pk, &pop_msg, &new_pq_pop_sig, &ctx);

        // Audit v2.3 Fix (QM-R3-HIGH-1): Mandatory Ed25519 Proof-of-Possession in Hybrid mode.
        if new_mode == AuthMode::HybridEd25519AndPq {
            let ed_pk = new_ed25519_pk.clone().ok_or(AccountError::InvalidConfig)?;
            let ed_pop = new_ed25519_pop_sig.ok_or(AccountError::MissingEd25519Signature)?;
            env.crypto().ed25519_verify(&ed_pk, &pop_msg, &ed_pop);
        }

        state.mode = new_mode;
        state.pq_pk = new_pq_pk;
        state.ed25519_pk = new_ed25519_pk;
        env.storage().instance().set(&DataKey::State, &state);

        PqAccountUpdated {
            mode: state.mode,
            frozen: state.frozen,
        }
        .publish(&env);
        Ok(())
    }

    /// Freezes or unfreezes outbound contract invocations (self-unfreeze requires PQ auth).
    pub fn set_frozen(env: Env, frozen: bool) -> Result<(), AccountError> {
        env.current_contract_address().require_auth();
        bump_instance(&env);
        let mut state: AccountState = env
            .storage()
            .instance()
            .get(&DataKey::State)
            .ok_or(AccountError::NotInitialized)?;
        state.frozen = frozen;
        env.storage().instance().set(&DataKey::State, &state);

        PqAccountUpdated {
            mode: state.mode,
            frozen: state.frozen,
        }
        .publish(&env);
        Ok(())
    }
}

#[contractimpl]
impl CustomAccountInterface for PqAccount {
    type Signature = PqAuthProof;
    type Error = AccountError;

    /// Strictly read-only Soroban `__check_auth` (Audit Fix #3 — zero storage writes / zero footprint conflicts).
    fn __check_auth(
        env: Env,
        signature_payload: Hash<32>,
        signature: PqAuthProof,
        auth_contexts: Vec<Context>,
    ) -> Result<(), AccountError> {
        let state: AccountState = env
            .storage()
            .instance()
            .get(&DataKey::State)
            .ok_or(AccountError::NotInitialized)?;

        // Always verify native Protocol 30 CAP-87 NIST FIPS-204 ML-DSA-65 signature first.
        let payload_bytes: Bytes = signature_payload.clone().into();
        let ctx = Bytes::from_slice(&env, PQ_ACCOUNT_CONTEXT);
        env.crypto()
            .ml_dsa_65_verify(&state.pq_pk, &payload_bytes, &signature.pq_signature, &ctx);

        // In Hybrid mode, ALSO verify Ed25519 so BOTH classical and post-quantum keys must agree.
        if state.mode == AuthMode::HybridEd25519AndPq {
            let ed_pk = state
                .ed25519_pk
                .clone()
                .ok_or(AccountError::InvalidConfig)?;
            let ed_sig = signature
                .ed25519_signature
                .ok_or(AccountError::MissingEd25519Signature)?;
            env.crypto()
                .ed25519_verify(&ed_pk, &payload_bytes, &ed_sig);
        }

        // Audit Fix #6: while frozen, ONLY allow self-call `set_frozen` (blocks outbound AND `update_keys`).
        let self_addr = env.current_contract_address();
        let set_frozen_sym = Symbol::new(&env, "set_frozen");
        for context in auth_contexts.iter() {
            match context {
                Context::Contract(cc) => {
                    if state.frozen && !(cc.contract == self_addr && cc.fn_name == set_frozen_sym) {
                        return Err(AccountError::AccountFrozen);
                    }
                }
                Context::CreateContractHostFn(_) | Context::CreateContractWithCtorHostFn(_) => {
                    if state.frozen {
                        return Err(AccountError::AccountFrozen);
                    }
                    if !state.allow_contract_deploy {
                        return Err(AccountError::ContractDeploymentNotAllowed);
                    }
                }
            }
        }

        Ok(())
    }
}

#[cfg(test)]
mod test;
