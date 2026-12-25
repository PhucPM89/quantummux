#![no_std]

//! QuantumMux v5.0 — MinicryptWotsArk (3-Layer Defense-in-Depth: Classical -> Lattice -> Pure SHA-256)
//!
//! Breakthrough #1: Native On-Chain RFC-8391 WOTS+ (Winternitz One-Time Signature, Pure SHA-256).
//!   - 0 elliptic curves, 0 lattices — survives BOTH Shor's algorithm AND a SIKE/Rainbow-style
//!     cryptanalytic break of NIST FIPS-204 ML-DSA-65 (Module-LWE)!
//!   - Signature is 2,144 bytes (35% smaller than ML-DSA-65's 3,309 bytes!), compressed PK is 32 bytes.
//!   - Single WOTS+ nuclear signature can freeze/sweep an entire vault OR trigger global lattice-break
//!     emergency rotation strictly under Minicrypt (SHA-256 preimage resistance)!
//!
//! Breakthrough #2: 2-Phase Grover-Safe Commit-Reveal Seed Recovery Ark (Zero BN254 Weakness).
//!   - Unlike Groth16 (which a quantum computer can forge by breaking BN254 ECDLP!), 2-phase
//!     SHA-256 Commit-Reveal binds (seed_preimage, new_ml_dsa_65_pk_hash, claimer) BEFORE revealing
//!     anything to the mempool, then verifies CAP-87 ML-DSA-65 Proof-of-Possession on reveal!

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, xdr::ToXdr,
    Address, Bytes, BytesN, Env, String,
};

pub mod wots;

pub const FIPS204_ARK_CONTEXT: &[u8] = b"QuantumMux:MinicryptArk:v5";
const INSTANCE_TTL_THRESHOLD: u32 = 50_000;
const INSTANCE_TTL_EXTEND_TO: u32 = 500_000;
const ENTRY_TTL_THRESHOLD: u32 = 50_000;
const ENTRY_TTL_EXTEND_TO: u32 = 500_000;
const MIN_COMMIT_REVEAL_DELAY: u32 = 2;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum ArkError {
    VaultNotFound = 1,
    InvalidParams = 2,
    WotsKeyAlreadySpent = 3,
    InvalidWotsSignature = 4,
    SeedArkAlreadyRescued = 5,
    CommitNotFound = 6,
    CommitDelayNotElapsed = 7,
    CommitHashMismatch = 8,
    SeedCommitmentMismatch = 9,
    VaultNotSweptOrEmpty = 10,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MinicryptVault {
    pub id: u64,
    pub label: String,
    pub token: Address,
    pub balance: i128,
    /// Primary CAP-87 NIST FIPS-204 ML-DSA-65 public key (Lattice layer)
    pub ml_dsa_65_pk: BytesN<1952>,
    /// Layer-3 Minicrypt Emergency Key: RFC-8391 WOTS+ (Pure SHA-256, 0 curves, 0 lattices!)
    pub wots_pk_seed: BytesN<32>,
    pub wots_pk_root: BytesN<32>,
    pub wots_spent: bool,
    pub lattice_emergency_triggered: bool,
    /// Layer-3B Grover-Safe Seed Commitment: SHA-256("QMUX:V5:SEED_ARK:" || seed_preimage)
    pub seed_commitment: BytesN<32>,
    pub seed_rescued: bool,
    pub rescue_recipient: Address,
    pub created_ledger: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SeedRescueCommit {
    pub claimer: Address,
    pub commit_hash: BytesN<32>,
    pub commit_ledger: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct ArkStats {
    pub vault_count: u64,
    pub wots_verifications: u64,
    pub wots_sweeps_executed: u64,
    pub seed_rescues_executed: u64,
    pub total_rescued_stroops: i128,
    pub ledger_sequence: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SolvencyAudit {
    pub live_balance: i128,
    pub total_accounted: i128,
    pub is_solvent: bool,
    pub ledger_sequence: u32,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    VaultCount,
    WotsVerifications,
    WotsSweeps,
    SeedRescues,
    TotalRescued,
    Accounted(Address),
    Vault(u64),
    Commit(u64, Address),
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct WotsEmergencySweepEvent {
    #[topic]
    pub vault_id: u64,
    pub recipient: Address,
    pub amount: i128,
    pub ledger: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SeedArkRescuedEvent {
    #[topic]
    pub vault_id: u64,
    pub claimer: Address,
    pub new_ml_dsa_pk_hash: BytesN<32>,
    pub ledger: u32,
}

fn bump_inst(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_EXTEND_TO);
}

fn add_accounted(env: &Env, token: &Address, delta: i128) {
    let cur: i128 = env
        .storage()
        .instance()
        .get(&DataKey::Accounted(token.clone()))
        .unwrap_or(0);
    env.storage()
        .instance()
        .set(&DataKey::Accounted(token.clone()), &(cur + delta));
}

fn sub_accounted(env: &Env, token: &Address, delta: i128) {
    let cur: i128 = env
        .storage()
        .instance()
        .get(&DataKey::Accounted(token.clone()))
        .unwrap_or(0);
    env.storage()
        .instance()
        .set(&DataKey::Accounted(token.clone()), &(cur - delta));
}

fn load_vault(env: &Env, id: u64) -> Result<MinicryptVault, ArkError> {
    let key = DataKey::Vault(id);
    let v: MinicryptVault = env
        .storage()
        .persistent()
        .get(&key)
        .ok_or(ArkError::VaultNotFound)?;
    env.storage()
        .persistent()
        .extend_ttl(&key, ENTRY_TTL_THRESHOLD, ENTRY_TTL_EXTEND_TO);
    Ok(v)
}

fn save_vault(env: &Env, v: &MinicryptVault) {
    let key = DataKey::Vault(v.id);
    env.storage().persistent().set(&key, v);
    env.storage()
        .persistent()
        .extend_ttl(&key, ENTRY_TTL_THRESHOLD, ENTRY_TTL_EXTEND_TO);
}

#[contract]
pub struct MinicryptWotsArk;

#[contractimpl]
impl MinicryptWotsArk {
    /// Stateless public verifier for RFC-8391 WOTS+ (Pure SHA-256 Minicrypt — 0 curves, 0 lattices!).
    pub fn verify_wots_plus_sig(
        env: Env,
        pk_seed: BytesN<32>,
        pk_root: BytesN<32>,
        msg_digest32: BytesN<32>,
        sig_bytes: Bytes,
    ) -> bool {
        wots::verify_wots_plus(&env, &pk_seed, &pk_root, &msg_digest32, &sig_bytes)
    }

    pub fn preview_wots_sweep_digest(
        env: Env,
        vault_id: u64,
        recipient: Address,
        amount: i128,
    ) -> BytesN<32> {
        let mut msg = Bytes::from_slice(&env, b"QMUX:V5:WOTS_EMERGENCY_SWEEP:");
        msg.append(&Bytes::from_slice(&env, &env.ledger().network_id().to_array()));
        msg.append(&env.current_contract_address().to_xdr(&env));
        msg.append(&Bytes::from_slice(&env, &vault_id.to_be_bytes()));
        msg.append(&recipient.to_xdr(&env));
        msg.append(&Bytes::from_slice(&env, &amount.to_be_bytes()));
        env.crypto().sha256(&msg).into()
    }

    pub fn compute_seed_commitment(env: Env, seed_preimage: BytesN<32>) -> BytesN<32> {
        let mut msg = Bytes::from_slice(&env, b"QMUX:V5:SEED_ARK:");
        msg.append(&Bytes::from_slice(&env, &seed_preimage.to_array()));
        env.crypto().sha256(&msg).into()
    }

    pub fn preview_seed_rescue_commit(
        env: Env,
        vault_id: u64,
        claimer: Address,
        seed_preimage: BytesN<32>,
        new_ml_dsa_pk: BytesN<1952>,
    ) -> BytesN<32> {
        let new_pk_hash: BytesN<32> = env.crypto().sha256(&new_ml_dsa_pk.into()).into();
        let mut msg = Bytes::from_slice(&env, b"QMUX:V5:SEED_COMMIT:");
        msg.append(&Bytes::from_slice(&env, &env.ledger().network_id().to_array()));
        msg.append(&env.current_contract_address().to_xdr(&env));
        msg.append(&Bytes::from_slice(&env, &vault_id.to_be_bytes()));
        msg.append(&claimer.to_xdr(&env));
        msg.append(&Bytes::from_slice(&env, &seed_preimage.to_array()));
        msg.append(&Bytes::from_slice(&env, &new_pk_hash.to_array()));
        env.crypto().sha256(&msg).into()
    }

    pub fn preview_mldsa_pop_msg(
        env: Env,
        vault_id: u64,
        claimer: Address,
        new_ml_dsa_pk: BytesN<1952>,
    ) -> Bytes {
        let pk_hash: BytesN<32> = env.crypto().sha256(&new_ml_dsa_pk.into()).into();
        let mut msg = Bytes::from_slice(&env, b"QMUX:V5:SEED_RESCUE_POP:");
        msg.append(&Bytes::from_slice(&env, &env.ledger().network_id().to_array()));
        msg.append(&env.current_contract_address().to_xdr(&env));
        msg.append(&Bytes::from_slice(&env, &vault_id.to_be_bytes()));
        msg.append(&claimer.to_xdr(&env));
        msg.append(&Bytes::from_slice(&env, &pk_hash.to_array()));
        msg
    }

    /// Create a 3-Layer Defense-in-Depth Vault armed with:
    ///   - CAP-87 ML-DSA-65 Lattice Key
    ///   - RFC-8391 WOTS+ Pure SHA-256 Nuclear Kill-Switch Key (survives Lattice Break!)
    ///   - 2-Phase Grover-Safe SHA-256 Seed Recovery Commitment (survives Q-Day + lost hardware!)
    pub fn create_minicrypt_vault(
        env: Env,
        funder: Address,
        token: Address,
        label: String,
        ml_dsa_65_pk: BytesN<1952>,
        wots_pk_seed: BytesN<32>,
        wots_pk_root: BytesN<32>,
        seed_commitment: BytesN<32>,
        deposit_amount: i128,
    ) -> Result<u64, ArkError> {
        funder.require_auth();
        bump_inst(&env);
        let zero32 = BytesN::from_array(&env, &[0u8; 32]);
        if deposit_amount <= 0
            || label.len() > 64
            || wots_pk_root == zero32
            || seed_commitment == zero32
        {
            return Err(ArkError::InvalidParams);
        }
        let self_addr = env.current_contract_address();
        token::Client::new(&env, &token).transfer(&funder, &self_addr, &deposit_amount);
        add_accounted(&env, &token, deposit_amount);

        let id: u64 = env.storage().instance().get(&DataKey::VaultCount).unwrap_or(0) + 1;
        env.storage().instance().set(&DataKey::VaultCount, &id);

        let vault = MinicryptVault {
            id,
            label,
            token,
            balance: deposit_amount,
            ml_dsa_65_pk,
            wots_pk_seed,
            wots_pk_root,
            wots_spent: false,
            lattice_emergency_triggered: false,
            seed_commitment,
            seed_rescued: false,
            rescue_recipient: funder,
            created_ledger: env.ledger().sequence(),
        };
        save_vault(&env, &vault);
        Ok(id)
    }

    /// LAYER-3 MINICRYPT NUCLEAR KILL-SWITCH:
    /// Even if BOTH Ed25519/P-256 (Shor) AND NIST ML-DSA-65 (Lattice Break) fall,
    /// submitting a valid 2,144-byte RFC-8391 WOTS+ signature (PURE SHA-256!) sweeps 100%
    /// of vault funds to `recipient` and marks the WOTS+ key spent (one-time anti-replay)!
    pub fn execute_wots_emergency_sweep(
        env: Env,
        vault_id: u64,
        recipient: Address,
        wots_sig: Bytes,
    ) -> Result<i128, ArkError> {
        bump_inst(&env);
        let mut vault = load_vault(&env, vault_id)?;
        if vault.wots_spent {
            return Err(ArkError::WotsKeyAlreadySpent);
        }
        if vault.balance <= 0 {
            return Err(ArkError::VaultNotSweptOrEmpty);
        }
        let amount = vault.balance;
        let digest = Self::preview_wots_sweep_digest(env.clone(), vault_id, recipient.clone(), amount);
        if !wots::verify_wots_plus(&env, &vault.wots_pk_seed, &vault.wots_pk_root, &digest, &wots_sig) {
            return Err(ArkError::InvalidWotsSignature);
        }

        vault.wots_spent = true;
        vault.lattice_emergency_triggered = true;
        vault.balance = 0;
        vault.rescue_recipient = recipient.clone();
        save_vault(&env, &vault);

        let wv: u64 = env.storage().instance().get(&DataKey::WotsVerifications).unwrap_or(0) + 1;
        let ws: u64 = env.storage().instance().get(&DataKey::WotsSweeps).unwrap_or(0) + 1;
        let tr: i128 = env.storage().instance().get(&DataKey::TotalRescued).unwrap_or(0) + amount;
        env.storage().instance().set(&DataKey::WotsVerifications, &wv);
        env.storage().instance().set(&DataKey::WotsSweeps, &ws);
        env.storage().instance().set(&DataKey::TotalRescued, &tr);

        let self_addr = env.current_contract_address();
        sub_accounted(&env, &vault.token, amount);
        token::Client::new(&env, &vault.token).transfer(&self_addr, &recipient, &amount);

        WotsEmergencySweepEvent {
            vault_id,
            recipient,
            amount,
            ledger: env.ledger().sequence(),
        }
        .publish(&env);

        Ok(amount)
    }

    /// PHASE 1 (Commit): Grover-Safe Anti-Frontrun Seed Recovery Commit (reveals ZERO seed bytes!).
    pub fn commit_seed_rescue(
        env: Env,
        vault_id: u64,
        claimer: Address,
        commit_hash: BytesN<32>,
    ) -> Result<u32, ArkError> {
        claimer.require_auth();
        bump_inst(&env);
        let vault = load_vault(&env, vault_id)?;
        if vault.seed_rescued {
            return Err(ArkError::SeedArkAlreadyRescued);
        }
        let ledger = env.ledger().sequence();
        let rec = SeedRescueCommit {
            claimer: claimer.clone(),
            commit_hash,
            commit_ledger: ledger,
        };
        let key = DataKey::Commit(vault_id, claimer);
        env.storage().persistent().set(&key, &rec);
        env.storage()
            .persistent()
            .extend_ttl(&key, ENTRY_TTL_THRESHOLD, ENTRY_TTL_EXTEND_TO);
        Ok(ledger)
    }

    /// PHASE 2 (Reveal after >= 2 ledgers): Reveals `seed_preimage`, proves `SHA-256` match,
    /// verifies native CAP-87 `ml_dsa_65_verify` PoP on the brand-new 1,952-byte PQ key,
    /// and atomically rotates the vault's ML-DSA-65 master key!
    pub fn reveal_seed_rescue_to_mldsa65(
        env: Env,
        vault_id: u64,
        claimer: Address,
        seed_preimage: BytesN<32>,
        new_ml_dsa_pk: BytesN<1952>,
        new_ml_dsa_pop_sig: BytesN<3309>,
    ) -> Result<BytesN<32>, ArkError> {
        claimer.require_auth();
        bump_inst(&env);
        let mut vault = load_vault(&env, vault_id)?;
        if vault.seed_rescued {
            return Err(ArkError::SeedArkAlreadyRescued);
        }
        let key = DataKey::Commit(vault_id, claimer.clone());
        let commit: SeedRescueCommit = env
            .storage()
            .persistent()
            .get(&key)
            .ok_or(ArkError::CommitNotFound)?;
        if env.ledger().sequence() < commit.commit_ledger + MIN_COMMIT_REVEAL_DELAY {
            return Err(ArkError::CommitDelayNotElapsed);
        }

        let expected_commit = Self::preview_seed_rescue_commit(
            env.clone(),
            vault_id,
            claimer.clone(),
            seed_preimage.clone(),
            new_ml_dsa_pk.clone(),
        );
        if expected_commit != commit.commit_hash {
            return Err(ArkError::CommitHashMismatch);
        }
        let expected_seed_c = Self::compute_seed_commitment(env.clone(), seed_preimage);
        if expected_seed_c != vault.seed_commitment {
            return Err(ArkError::SeedCommitmentMismatch);
        }

        // Native Protocol 30 CAP-87 NIST FIPS-204 ML-DSA-65 Proof-of-Possession on new key!
        let pop_msg =
            Self::preview_mldsa_pop_msg(env.clone(), vault_id, claimer.clone(), new_ml_dsa_pk.clone());
        let ctx = Bytes::from_slice(&env, FIPS204_ARK_CONTEXT);
        env.crypto()
            .ml_dsa_65_verify(&new_ml_dsa_pk, &pop_msg, &new_ml_dsa_pop_sig, &ctx);

        let new_pk_hash: BytesN<32> = env.crypto().sha256(&new_ml_dsa_pk.clone().into()).into();
        vault.ml_dsa_65_pk = new_ml_dsa_pk;
        vault.seed_rescued = true;
        vault.rescue_recipient = claimer.clone();
        save_vault(&env, &vault);
        env.storage().persistent().remove(&key);

        let sr: u64 = env.storage().instance().get(&DataKey::SeedRescues).unwrap_or(0) + 1;
        env.storage().instance().set(&DataKey::SeedRescues, &sr);

        SeedArkRescuedEvent {
            vault_id,
            claimer,
            new_ml_dsa_pk_hash: new_pk_hash.clone(),
            ledger: env.ledger().sequence(),
        }
        .publish(&env);

        Ok(new_pk_hash)
    }

    pub fn is_lattice_emergency_active(env: Env, vault_id: u64) -> bool {
        load_vault(&env, vault_id)
            .map(|v| v.lattice_emergency_triggered)
            .unwrap_or(false)
    }

    pub fn get_vault(env: Env, vault_id: u64) -> Result<MinicryptVault, ArkError> {
        load_vault(&env, vault_id)
    }

    pub fn get_stats(env: Env) -> ArkStats {
        ArkStats {
            vault_count: env.storage().instance().get(&DataKey::VaultCount).unwrap_or(0),
            wots_verifications: env.storage().instance().get(&DataKey::WotsVerifications).unwrap_or(0),
            wots_sweeps_executed: env.storage().instance().get(&DataKey::WotsSweeps).unwrap_or(0),
            seed_rescues_executed: env.storage().instance().get(&DataKey::SeedRescues).unwrap_or(0),
            total_rescued_stroops: env.storage().instance().get(&DataKey::TotalRescued).unwrap_or(0),
            ledger_sequence: env.ledger().sequence(),
        }
    }

    pub fn audit_solvency(env: Env, token: Address) -> SolvencyAudit {
        let live = token::Client::new(&env, &token).balance(&env.current_contract_address());
        let accounted: i128 = env
            .storage()
            .instance()
            .get(&DataKey::Accounted(token))
            .unwrap_or(0);
        SolvencyAudit {
            live_balance: live,
            total_accounted: accounted,
            is_solvent: live >= accounted,
            ledger_sequence: env.ledger().sequence(),
        }
    }
}

#[cfg(test)]
mod test;
