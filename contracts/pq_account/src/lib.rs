#![no_std]

use soroban_sdk::{
    auth::{Context, CustomAccountInterface},
    contract, contractclient, contracterror, contractevent, contractimpl, contracttype,
    crypto::Hash,
    xdr::ToXdr,
    Address, Bytes, BytesN, Env, Symbol, Vec,
};

pub const PQ_ACCOUNT_CONTEXT: &[u8] = b"QuantumMux:PqAccount:v1";

const INSTANCE_TTL_THRESHOLD: u32 = 17_280;
const INSTANCE_TTL_BUMP: u32 = 518_400;

/// Minimal read-only cross-contract interface to `QuantumMux`'s NUMS Proof-of-Shor Q-Day Canary.
#[allow(dead_code)]
#[contractclient(name = "QDayCanaryClient")]
pub trait QDayCanaryOracle {
    fn is_qday_active(env: Env) -> bool;
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum AccountError {
    NotInitialized = 1,
    MissingEd25519Signature = 2,
    ContractDeploymentNotAllowed = 3,
    AccountFrozen = 4,
    InvalidConfig = 5,
    MissingPqSignature = 6,
    MissingPasskeySignature = 7,
    PasskeyKilledByQDay = 8,
    PasskeyCannotAdminSelf = 9,
    InvalidPasskeyPubkey = 10,
}

#[contracttype]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
pub enum AuthMode {
    /// Verifies strictly NIST FIPS-204 ML-DSA-65 (100% immune to Shor's algorithm).
    PqOnly = 0,
    /// Requires BOTH classic Ed25519 AND NIST FIPS-204 ML-DSA-65 (auto-upgrades to pure ML-DSA-65 on Q-Day).
    HybridEd25519AndPq = 1,
    /// v3.0 Autonomous Q-Day Survival Mode: allows 1-tap Hardware Passkey (`secp256r1`) for everyday
    /// outbound DeFi TXs pre-Q-Day (self-admin still requires ML-DSA-65), and AUTOMATICALLY KILLS
    /// Passkey fast-path the exact ledger `QuantumMux::is_qday_active()` triggers — enforcing 100%
    /// pure NIST FIPS-204 ML-DSA-65 with ZERO user migration TXs!
    PasskeyWithPqQDayAutoUpgrade = 2,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PqAuthProof {
    pub pq_signature: Option<BytesN<3309>>,
    pub ed25519_signature: Option<BytesN<64>>,
    pub passkey_p256_sig: Option<BytesN<64>>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct AccountState {
    pub mode: AuthMode,
    pub pq_pk: BytesN<1952>,
    pub ed25519_pk: Option<BytesN<32>>,
    pub passkey_p256_pk: Option<BytesN<65>>,
    pub qday_canary_contract: Option<Address>,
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

fn query_qday_active(env: &Env, canary: &Option<Address>) -> bool {
    match canary {
        Some(addr) => QDayCanaryClient::new(env, addr).is_qday_active(),
        None => false,
    }
}

#[contract]
pub struct PqAccount;

#[contractimpl]
impl PqAccount {
    /// Initializes a reusable Protocol 30 CAP-87 Post-Quantum Smart Account.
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
            passkey_p256_pk: None,
            qday_canary_contract: None,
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

    pub fn is_qday_lockdown_active(env: Env) -> Result<bool, AccountError> {
        let state = Self::get_state(env.clone())?;
        Ok(query_qday_active(&env, &state.qday_canary_contract))
    }

    pub fn preview_update_pop_msg(env: Env, new_pq_pk: BytesN<1952>) -> Bytes {
        build_update_pop_msg(&env, &new_pq_pk)
    }

    /// v3.0: Bind QuantumMux's on-chain NUMS Proof-of-Shor Q-Day Canary AND optional 65-byte
    /// secp256r1 Hardware Passkey. Always requires full ML-DSA-65 authorization via `__check_auth`!
    pub fn bind_qday_canary(
        env: Env,
        canary_contract: Address,
        passkey_p256_pk: Option<BytesN<65>>,
        enable_passkey_auto_upgrade: bool,
    ) -> Result<AccountState, AccountError> {
        env.current_contract_address().require_auth();
        bump_instance(&env);
        let mut state = Self::get_state(env.clone())?;
        if state.frozen {
            return Err(AccountError::AccountFrozen);
        }
        if let Some(ref pk) = passkey_p256_pk {
            if pk.to_array()[0] != 0x04 {
                return Err(AccountError::InvalidPasskeyPubkey);
            }
        }
        if enable_passkey_auto_upgrade && passkey_p256_pk.is_none() && state.passkey_p256_pk.is_none() {
            return Err(AccountError::InvalidConfig);
        }
        state.qday_canary_contract = Some(canary_contract);
        if passkey_p256_pk.is_some() {
            state.passkey_p256_pk = passkey_p256_pk;
        }
        if enable_passkey_auto_upgrade {
            state.mode = AuthMode::PasskeyWithPqQDayAutoUpgrade;
        }
        env.storage().instance().set(&DataKey::State, &state);
        PqAccountUpdated {
            mode: state.mode,
            frozen: state.frozen,
        }
        .publish(&env);
        Ok(state)
    }

    /// Rotates keys or switches mode. Requires full ML-DSA-65 `__check_auth` + ML-DSA-65 PoP!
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
        let mut state = Self::get_state(env.clone())?;
        if state.frozen {
            return Err(AccountError::AccountFrozen);
        }
        if new_mode == AuthMode::PasskeyWithPqQDayAutoUpgrade && state.passkey_p256_pk.is_none() {
            return Err(AccountError::InvalidConfig);
        }

        let pop_msg = build_update_pop_msg(&env, &new_pq_pk);
        let ctx = Bytes::from_slice(&env, PQ_ACCOUNT_CONTEXT);
        env.crypto()
            .ml_dsa_65_verify(&new_pq_pk, &pop_msg, &new_pq_pop_sig, &ctx);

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

    /// Freezes or unfreezes outbound contract invocations (self-unfreeze requires full ML-DSA-65 auth).
    pub fn set_frozen(env: Env, frozen: bool) -> Result<(), AccountError> {
        env.current_contract_address().require_auth();
        bump_instance(&env);
        let mut state = Self::get_state(env.clone())?;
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

    /// Strictly read-only Soroban `__check_auth` (zero storage writes / zero footprint contention!)
    /// featuring Autonomous Cross-Contract Q-Day Post-Quantum Auto-Lockdown!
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

        let self_addr = env.current_contract_address();
        let set_frozen_sym = Symbol::new(&env, "set_frozen");
        let mut touches_self = false;

        for context in auth_contexts.iter() {
            match context {
                Context::Contract(cc) => {
                    if cc.contract == self_addr {
                        touches_self = true;
                    }
                    if state.frozen && !(cc.contract == self_addr && cc.fn_name == set_frozen_sym) {
                        return Err(AccountError::AccountFrozen);
                    }
                }
                Context::CreateContractHostFn(_) | Context::CreateContractWithCtorHostFn(_) => {
                    touches_self = true;
                    if state.frozen {
                        return Err(AccountError::AccountFrozen);
                    }
                    if !state.allow_contract_deploy {
                        return Err(AccountError::ContractDeploymentNotAllowed);
                    }
                }
            }
        }

        // Read-only cross-contract check of QuantumMux's NUMS Proof-of-Shor Q-Day Canary!
        let qday_active = query_qday_active(&env, &state.qday_canary_contract);
        let payload_bytes: Bytes = signature_payload.clone().into();
        let ctx = Bytes::from_slice(&env, PQ_ACCOUNT_CONTEXT);

        match state.mode {
            AuthMode::PqOnly => {
                let pq_sig = signature
                    .pq_signature
                    .ok_or(AccountError::MissingPqSignature)?;
                env.crypto()
                    .ml_dsa_65_verify(&state.pq_pk, &payload_bytes, &pq_sig, &ctx);
            }
            AuthMode::HybridEd25519AndPq => {
                let pq_sig = signature
                    .pq_signature
                    .ok_or(AccountError::MissingPqSignature)?;
                env.crypto()
                    .ml_dsa_65_verify(&state.pq_pk, &payload_bytes, &pq_sig, &ctx);
                // Pre-Q-Day: require BOTH Ed25519 + ML-DSA-65.
                // Once Q-Day triggers: autonomously drop broken Ed25519 requirement -> pure ML-DSA-65!
                if !qday_active {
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
            }
            AuthMode::PasskeyWithPqQDayAutoUpgrade => {
                // If ML-DSA-65 signature is provided, always verify pure Post-Quantum (works pre & post Q-Day!).
                if let Some(pq_sig) = signature.pq_signature {
                    env.crypto()
                        .ml_dsa_65_verify(&state.pq_pk, &payload_bytes, &pq_sig, &ctx);
                } else {
                    // Hardware Passkey (secp256r1) fast path:
                    // 1. IMMEDIATELY KILLED on Q-Day (zero migration TX needed!)
                    if qday_active {
                        return Err(AccountError::PasskeyKilledByQDay);
                    }
                    // 2. NEVER allowed to self-admin (`update_keys`, `set_frozen`, `bind_qday_canary`, deploy)
                    if touches_self {
                        return Err(AccountError::PasskeyCannotAdminSelf);
                    }
                    let pk = state
                        .passkey_p256_pk
                        .clone()
                        .ok_or(AccountError::InvalidConfig)?;
                    let p256_sig = signature
                        .passkey_p256_sig
                        .ok_or(AccountError::MissingPasskeySignature)?;
                    env.crypto()
                        .secp256r1_verify(&pk, &signature_payload, &p256_sig);
                }
            }
        }

        Ok(())
    }
}

#[cfg(test)]
mod test;
