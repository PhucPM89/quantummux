#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, token, xdr::ToXdr, Address,
    Bytes, BytesN, Env, MuxedAddress, String, Vec,
};

pub const ML_DSA_65_PK_LEN: usize = 1952;
pub const ML_DSA_65_SIG_LEN: usize = 3309;
pub const FIPS204_CONTEXT: &[u8] = b"QuantumMux:v1";
pub const DAY_SECONDS: u64 = 86_400;
pub const MAX_BATCH_LEGS: u32 = 16;
pub const MAX_GUARDIANS: u32 = 5;
pub const MIN_RECOVERY_TIMELOCK_SECONDS: u64 = 60;
pub const MAX_MERKLE_DEPTH: u32 = 20;
/// Verifiably backdoor-free Nothing-Up-My-Sleeve (NUMS) prime-order Curve25519 point:
/// `8 * hash_to_curve(SHA-256("QuantumMux:NUMS:ProofOfShorCanary:StellarProtocol30:v1" || 3u32_be))`
/// Stellar StrKey: `GB5HTO2W3ZKLV5GMVY7DIHFWWZN3IQDSFV7SGWKZFWBLYQVNRVVHKLHR`
/// No human knows its discrete logarithm; producing a valid Ed25519 signature for this point
/// mathematically proves Ed25519 / Curve25519 has been broken (Shor's algorithm / ECDLP break).
pub const NUMS_QDAY_CANARY_PK: [u8; 32] = [
    0x7a, 0x79, 0xbb, 0x56, 0xde, 0x54, 0xba, 0xf4, 0xcc, 0xae, 0x3e, 0x34, 0x1c, 0xb6, 0xb6, 0x5b,
    0xb4, 0x40, 0x72, 0x2d, 0x7f, 0x23, 0x59, 0x59, 0x2d, 0x82, 0xbc, 0x42, 0xad, 0x8d, 0x6a, 0x75,
];
/// v4.0 Verifiably backdoor-free Nothing-Up-My-Sleeve (NUMS) NIST P-256 (`secp256r1`) uncompressed point:
/// `x = SHA-256("QuantumMux:NUMS:secp256r1:ShorCanary:v4:1")`, `y = sqrt(x^3 - 3x + b) mod p` (`0x04 || x || y`).
/// No human knows its discrete logarithm; producing a valid CAP-51 ECDSA-P256 signature for this point
/// mathematically proves NIST P-256 (Passkeys / WebAuthn / Apple Enclave) has fallen to Shor's algorithm!
pub const NUMS_P256_QDAY_CANARY_PK: [u8; 65] = [
    0x04, 0x61, 0x54, 0x83, 0x79, 0x01, 0x52, 0x91, 0x89, 0xf4, 0x14, 0x37, 0x1d, 0x0d, 0x79, 0x35,
    0xe0, 0x9c, 0x53, 0xb8, 0xd3, 0x56, 0x69, 0x28, 0xa1, 0xf9, 0xdd, 0xe9, 0xd5, 0xac, 0x9d, 0x9e,
    0x6f, 0x69, 0x4c, 0x27, 0x3d, 0x99, 0xaf, 0xd8, 0x70, 0xe6, 0x16, 0xea, 0xd0, 0x6d, 0xc4, 0x23,
    0x0c, 0xa1, 0x55, 0x6e, 0x10, 0xe3, 0xe3, 0x58, 0x8a, 0x3e, 0x31, 0x32, 0xfb, 0xe3, 0x7f, 0x79,
    0xd4,
];
/// Bit 63 partitions the 64-bit CAP-84 `W...` sub-account namespace:
/// - `[1, 2^63 - 1]`: institutional managed sub-accounts (admin + owner dual ML-DSA-65)
/// - `[2^63, 2^64 - 1]`: permissionless self-derived PQ sub-accounts (`sha256(pq_pk)[0..8] | (1 << 63)`)
pub const DERIVED_SUB_ID_FLAG: u64 = 1u64 << 63;

const INSTANCE_TTL_THRESHOLD: u32 = 17_280; // ~1 day
const INSTANCE_TTL_BUMP: u32 = 518_400; // ~30 days
const PERSISTENT_TTL_THRESHOLD: u32 = 17_280;
const PERSISTENT_TTL_BUMP: u32 = 518_400;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum VaultError {
    InvalidSubAccountId = 1,
    SubAccountAlreadyExists = 2,
    SubAccountNotFound = 3,
    InvalidMuxedTarget = 4,
    InvalidAmount = 5,
    InvalidPolicyLimits = 6,
    InsufficientBalance = 7,
    SubAccountFrozen = 8,
    SignatureExpired = 9,
    InvalidNonce = 10,
    PerTxLimitExceeded = 11,
    DailyLimitExceeded = 12,
    ArithmeticOverflow = 13,
    CustodyDeltaMismatch = 14,
    ExceedsUnattributedSurplus = 15,
    DuplicateLedgerRef = 16,
    SelfTransferNotAllowed = 17,
    InvalidLabel = 18,
    IdenticalKeyRotation = 19,
    SessionNotFound = 20,
    SessionRevoked = 21,
    SessionExpired = 22,
    SessionTokenMismatch = 23,
    SessionLimitExceeded = 24,
    InvalidSessionConfig = 25,
    InvalidBatch = 26,
    InvalidGuardianConfig = 27,
    GuardianNotFound = 28,
    RecoveryNotActive = 29,
    RecoveryTimelockNotElapsed = 30,
    DuplicateGuardianApproval = 31,
    GlobalQDayActive = 32,
    QDayAlreadyTriggered = 33,
    HoneypotNotArmed = 34,
    MerkleBatchNotFound = 35,
    MerkleBatchExpired = 36,
    MerkleBatchNotExpired = 37,
    MerkleLeafAlreadyClaimed = 38,
    InvalidMerkleProof = 39,
    InvalidMerkleConfig = 40,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SubAccount {
    pub sub_id: u64,
    pub label: String,
    pub pq_pk: BytesN<1952>,
    pub nonce: u64,
    pub frozen: bool,
    pub created_at: u64,
    pub total_withdrawals: u32,
    pub total_internal_transfers: u32,
}

/// Per-(sub_id, token) spending policy so limits for XLM, USDC, and RWA tokens never collide.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TokenPolicy {
    pub per_tx_limit: i128,
    pub daily_limit: i128,
    pub daily_spent: i128,
    pub daily_window_start: u64,
}

/// Scoped Ed25519 operational session key governed by a sub-account's Master ML-DSA-65 key.
/// Enables high-frequency low-fee operational spending strictly capped in token, amount, and time,
/// while guaranteeing a compromised Ed25519 key can NEVER drain the vault, escalate limits,
/// or survive a single Master ML-DSA-65 `revoke_session_pq` kill-switch transaction.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SessionKey {
    pub ed25519_pk: BytesN<32>,
    pub token: Address,
    pub max_per_tx: i128,
    pub max_total: i128,
    pub spent: i128,
    pub epoch: u64,
    pub nonce: u64,
    pub expires_at: u64,
    pub revoked: bool,
}

/// Single transfer leg inside an amortized `batch_transfer_internal_pq` clearing.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct BatchTransferLeg {
    pub to_muxed: MuxedAddress,
    pub amount: i128,
}

/// Post-Quantum M-of-N Guardian set for institutional key recovery (stored as SHA-256 key hashes
/// to keep persistent storage ultra-compact while still verifying full 1,952-byte ML-DSA-65 keys).
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GuardianConfig {
    pub guardian_pk_hashes: Vec<BytesN<32>>,
    pub threshold: u32,
    pub timelock_seconds: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GuardianApproval {
    pub guardian_pk: BytesN<1952>,
    pub signature: BytesN<3309>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RecoveryRequest {
    pub new_pq_pk: BytesN<1952>,
    pub initiated_at: u64,
    pub executable_at: u64,
    pub approvals_count: u32,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SolvencyReport {
    pub token: Address,
    pub live_balance: i128,
    pub total_accounted: i128,
    pub unattributed_direct_deposits: i128,
    pub is_solvent: bool,
    pub ledger_sequence: u32,
    pub ledger_timestamp: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct VaultStats {
    pub sub_account_count: u64,
    pub admin_nonce: u64,
    pub total_pq_verifications: u64,
    pub total_muxed_deposits: u64,
    pub total_internal_clearings: u64,
    pub total_session_spends: u64,
}

/// Global Dual-Curve Zero-Oracle Proof-of-Shor Circuit Breaker status (Ed25519 + NIST P-256).
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct QDayStatus {
    pub canary_pk: BytesN<32>,
    pub qday_active: bool,
    pub triggered_ledger: u32,
    pub p256_canary_pk: BytesN<65>,
    pub p256_qday_active: bool,
    pub p256_triggered_ledger: u32,
    pub any_curve_broken: bool,
    pub bounty_balance: i128,
}

/// Per-treasury Active Breach Honeypot Tripwire (catches stolen Ed25519 hot keys TODAY).
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct HoneypotConfig {
    pub decoy_pk: BytesN<32>,
    pub tripped: bool,
    pub trip_count: u32,
    pub last_tripped_ledger: u32,
    pub last_attacker_tag: String,
}

/// Grover-Safe Post-Quantum Merkle Clearing Batch (1 ML-DSA-65 sig -> up to 2^20 payouts).
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MerkleBatch {
    pub batch_id: u64,
    pub from_sub_id: u64,
    pub token: Address,
    pub merkle_root: BytesN<32>,
    pub total_amount: i128,
    pub remaining_amount: i128,
    pub leaf_count: u32,
    pub claimed_count: u32,
    pub expires_at: u64,
    pub reclaimed: bool,
}

#[contracttype]
#[derive(Clone)]
enum DataKey {
    AdminPk,
    AdminNonce,
    SubAccountCount,
    TotalPqVerifications,
    TotalMuxedDeposits,
    TotalInternalClearings,
    TotalSessionSpends,
    SubAccount(u64),
    SubBalance(u64, Address),
    TokenPolicy(u64, Address),
    Session(u64),
    Guardians(u64),
    Recovery(u64),
    RecoveryNonce(u64),
    TotalAccounted(Address),
    AttributedRef(BytesN<32>),
    GlobalQDayMode,
    QDayTriggeredLedger,
    P256QDayMode,
    P256QDayTriggeredLedger,
    QDayBounty(Address),
    Honeypot(u64),
    MerkleBatchCount,
    MerkleBatch(u64),
    MerkleClaimBucket(u64, u32),
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SubAccountRegistered {
    #[topic]
    pub sub_id: u64,
    pub label: String,
    pub managed: bool,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MuxedDepositRecorded {
    #[topic]
    pub sub_id: u64,
    #[topic]
    pub token: Address,
    pub from: Address,
    pub amount: i128,
    pub new_balance: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct DirectMuxedDepositAttributed {
    #[topic]
    pub sub_id: u64,
    #[topic]
    pub token: Address,
    pub amount: i128,
    pub ledger_ref: BytesN<32>,
    pub new_balance: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PqWithdrawalSettled {
    #[topic]
    pub sub_id: u64,
    #[topic]
    pub token: Address,
    pub to: Address,
    pub to_muxed_id: Option<u64>,
    pub amount: i128,
    pub nonce: u64,
    pub remaining_balance: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct InternalPqTransferSettled {
    #[topic]
    pub from_sub_id: u64,
    #[topic]
    pub to_sub_id: u64,
    #[topic]
    pub token: Address,
    pub amount: i128,
    pub nonce: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PqKeyRotated {
    #[topic]
    pub sub_id: u64,
    pub nonce: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct AdminPqKeyRotated {
    pub admin_nonce: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct LockdownUpdated {
    #[topic]
    pub sub_id: u64,
    pub frozen: bool,
    pub nonce: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct TokenPolicyUpdated {
    #[topic]
    pub sub_id: u64,
    #[topic]
    pub token: Address,
    pub per_tx_limit: i128,
    pub daily_limit: i128,
    pub nonce: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SessionAuthorized {
    #[topic]
    pub sub_id: u64,
    #[topic]
    pub token: Address,
    pub ed25519_pk: BytesN<32>,
    pub max_per_tx: i128,
    pub max_total: i128,
    pub expires_at: u64,
    pub nonce: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SessionSpendSettled {
    #[topic]
    pub sub_id: u64,
    #[topic]
    pub token: Address,
    pub to: Address,
    pub to_muxed_id: Option<u64>,
    pub amount: i128,
    pub session_nonce: u64,
    pub session_spent: i128,
    pub remaining_balance: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct SessionRevoked {
    #[topic]
    pub sub_id: u64,
    pub ed25519_pk: BytesN<32>,
    pub nonce: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct BatchPqClearingSettled {
    #[topic]
    pub from_sub_id: u64,
    #[topic]
    pub token: Address,
    pub leg_count: u32,
    pub total_amount: i128,
    pub nonce: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GuardiansConfigured {
    #[topic]
    pub sub_id: u64,
    pub guardian_count: u32,
    pub threshold: u32,
    pub timelock_seconds: u64,
    pub nonce: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RecoveryInitiated {
    #[topic]
    pub sub_id: u64,
    pub executable_at: u64,
    pub approvals_count: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RecoveryExecuted {
    #[topic]
    pub sub_id: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct RecoveryCancelled {
    #[topic]
    pub sub_id: u64,
    pub nonce: u64,
}

fn bump_instance(env: &Env) {
    env.storage()
        .instance()
        .extend_ttl(INSTANCE_TTL_THRESHOLD, INSTANCE_TTL_BUMP);
}

fn read_sub_account(env: &Env, sub_id: u64) -> Result<SubAccount, VaultError> {
    let key = DataKey::SubAccount(sub_id);
    let sub: SubAccount = env
        .storage()
        .persistent()
        .get(&key)
        .ok_or(VaultError::SubAccountNotFound)?;
    env.storage()
        .persistent()
        .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
    Ok(sub)
}

fn write_sub_account(env: &Env, sub: &SubAccount) {
    let key = DataKey::SubAccount(sub.sub_id);
    env.storage().persistent().set(&key, sub);
    env.storage()
        .persistent()
        .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
}

fn read_sub_balance(env: &Env, sub_id: u64, token: &Address) -> i128 {
    let key = DataKey::SubBalance(sub_id, token.clone());
    if let Some(bal) = env.storage().persistent().get::<DataKey, i128>(&key) {
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
        bal
    } else {
        0
    }
}

fn write_sub_balance(env: &Env, sub_id: u64, token: &Address, balance: i128) {
    let key = DataKey::SubBalance(sub_id, token.clone());
    env.storage().persistent().set(&key, &balance);
    env.storage()
        .persistent()
        .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
}

fn read_token_policy(env: &Env, sub_id: u64, token: &Address) -> TokenPolicy {
    let key = DataKey::TokenPolicy(sub_id, token.clone());
    if let Some(pol) = env.storage().persistent().get::<DataKey, TokenPolicy>(&key) {
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
        pol
    } else {
        TokenPolicy {
            per_tx_limit: 0,
            daily_limit: 0,
            daily_spent: 0,
            daily_window_start: env.ledger().timestamp(),
        }
    }
}

fn write_token_policy(env: &Env, sub_id: u64, token: &Address, policy: &TokenPolicy) {
    let key = DataKey::TokenPolicy(sub_id, token.clone());
    env.storage().persistent().set(&key, policy);
    env.storage()
        .persistent()
        .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
}

fn read_session(env: &Env, sub_id: u64) -> Option<SessionKey> {
    let key = DataKey::Session(sub_id);
    if let Some(session) = env.storage().persistent().get::<DataKey, SessionKey>(&key) {
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
        Some(session)
    } else {
        None
    }
}

fn write_session(env: &Env, sub_id: u64, session: &SessionKey) {
    let key = DataKey::Session(sub_id);
    env.storage().persistent().set(&key, session);
    env.storage()
        .persistent()
        .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
}

fn read_guardians(env: &Env, sub_id: u64) -> Option<GuardianConfig> {
    let key = DataKey::Guardians(sub_id);
    if let Some(cfg) = env.storage().persistent().get::<DataKey, GuardianConfig>(&key) {
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
        Some(cfg)
    } else {
        None
    }
}

fn write_guardians(env: &Env, sub_id: u64, cfg: &GuardianConfig) {
    let key = DataKey::Guardians(sub_id);
    env.storage().persistent().set(&key, cfg);
    env.storage()
        .persistent()
        .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
}

fn read_recovery(env: &Env, sub_id: u64) -> Option<RecoveryRequest> {
    let key = DataKey::Recovery(sub_id);
    if let Some(req) = env.storage().persistent().get::<DataKey, RecoveryRequest>(&key) {
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
        Some(req)
    } else {
        None
    }
}

fn write_recovery(env: &Env, sub_id: u64, req: &RecoveryRequest) {
    let key = DataKey::Recovery(sub_id);
    env.storage().persistent().set(&key, req);
    env.storage()
        .persistent()
        .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
}

fn remove_recovery(env: &Env, sub_id: u64) {
    env.storage().persistent().remove(&DataKey::Recovery(sub_id));
}

fn read_recovery_nonce(env: &Env, sub_id: u64) -> u64 {
    let key = DataKey::RecoveryNonce(sub_id);
    if let Some(rn) = env.storage().persistent().get::<DataKey, u64>(&key) {
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
        rn
    } else {
        0
    }
}

fn write_recovery_nonce(env: &Env, sub_id: u64, nonce: u64) {
    let key = DataKey::RecoveryNonce(sub_id);
    env.storage().persistent().set(&key, &nonce);
    env.storage()
        .persistent()
        .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
}

fn read_total_accounted(env: &Env, token: &Address) -> i128 {
    let key = DataKey::TotalAccounted(token.clone());
    if let Some(total) = env.storage().persistent().get::<DataKey, i128>(&key) {
        env.storage()
            .persistent()
            .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
        total
    } else {
        0
    }
}

fn write_total_accounted(env: &Env, token: &Address, total: i128) {
    let key = DataKey::TotalAccounted(token.clone());
    env.storage().persistent().set(&key, &total);
    env.storage()
        .persistent()
        .extend_ttl(&key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
}

fn increment_instance_counter(env: &Env, key: &DataKey) -> Result<u64, VaultError> {
    let cur: u64 = env.storage().instance().get(key).unwrap_or(0);
    let next = cur.checked_add(1).ok_or(VaultError::ArithmeticOverflow)?;
    env.storage().instance().set(key, &next);
    Ok(next)
}

fn compute_derived_sub_id(env: &Env, pq_pk: &BytesN<1952>) -> u64 {
    let digest = env.crypto().sha256(&pq_pk.clone().into()).to_array();
    let raw = u64::from_be_bytes([
        digest[0], digest[1], digest[2], digest[3], digest[4], digest[5], digest[6], digest[7],
    ]);
    // Bit 63 guarantees mathematical separation from institutional managed IDs [1, 2^63 - 1].
    raw | DERIVED_SUB_ID_FLAG
}

fn extract_vault_sub_id(env: &Env, muxed: &MuxedAddress) -> Result<u64, VaultError> {
    if muxed.address() != env.current_contract_address() {
        return Err(VaultError::InvalidMuxedTarget);
    }
    let id = muxed.id().ok_or(VaultError::InvalidMuxedTarget)?;
    if id == 0 {
        return Err(VaultError::InvalidSubAccountId);
    }
    Ok(id)
}

fn validate_limits(per_tx_limit: i128, daily_limit: i128) -> Result<(), VaultError> {
    if per_tx_limit < 0 || daily_limit < 0 {
        return Err(VaultError::InvalidPolicyLimits);
    }
    if per_tx_limit > 0 && daily_limit > 0 && per_tx_limit > daily_limit {
        return Err(VaultError::InvalidPolicyLimits);
    }
    Ok(())
}

fn check_and_record_token_spend(
    env: &Env,
    sub_id: u64,
    token: &Address,
    amount: i128,
) -> Result<(), VaultError> {
    let mut pol = read_token_policy(env, sub_id, token);
    if pol.per_tx_limit > 0 && amount > pol.per_tx_limit {
        return Err(VaultError::PerTxLimitExceeded);
    }
    let now = env.ledger().timestamp();
    if now >= pol.daily_window_start.saturating_add(DAY_SECONDS) {
        pol.daily_window_start = now;
        pol.daily_spent = 0;
    }
    let next_daily = pol
        .daily_spent
        .checked_add(amount)
        .ok_or(VaultError::ArithmeticOverflow)?;
    if pol.daily_limit > 0 && next_daily > pol.daily_limit {
        return Err(VaultError::DailyLimitExceeded);
    }
    pol.daily_spent = next_daily;
    write_token_policy(env, sub_id, token, &pol);
    Ok(())
}

fn append_u64_be(buf: &mut Bytes, v: u64) {
    buf.extend_from_slice(&v.to_be_bytes());
}

fn append_i128_be(buf: &mut Bytes, v: i128) {
    buf.extend_from_slice(&v.to_be_bytes());
}

fn append_len_prefixed(buf: &mut Bytes, data: &Bytes) {
    buf.extend_from_slice(&(data.len()).to_be_bytes());
    buf.append(data);
}

fn init_domain_payload(env: &Env, tag: &[u8]) -> Bytes {
    let mut msg = Bytes::from_slice(env, tag);
    let net_id = env.ledger().network_id();
    msg.extend_from_slice(&net_id.to_array());
    let contract_xdr = env.current_contract_address().to_xdr(env);
    append_len_prefixed(&mut msg, &contract_xdr);
    msg
}

fn build_register_self_payload(
    env: &Env,
    sub_id: u64,
    label: &String,
    pq_pk: &BytesN<1952>,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:REG_SELF:");
    append_u64_be(&mut msg, sub_id);
    let label_hash = env.crypto().sha256(&label.to_xdr(env));
    msg.extend_from_slice(&label_hash.to_array());
    let pk_hash = env.crypto().sha256(&pq_pk.clone().into());
    msg.extend_from_slice(&pk_hash.to_array());
    msg
}

fn build_register_managed_admin_payload(
    env: &Env,
    sub_id: u64,
    label: &String,
    pq_pk: &BytesN<1952>,
    admin_nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:REG_MANAGED:");
    append_u64_be(&mut msg, sub_id);
    let label_hash = env.crypto().sha256(&label.to_xdr(env));
    msg.extend_from_slice(&label_hash.to_array());
    let pk_hash = env.crypto().sha256(&pq_pk.clone().into());
    msg.extend_from_slice(&pk_hash.to_array());
    append_u64_be(&mut msg, admin_nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_rotate_admin_payload(
    env: &Env,
    new_admin_pq_pk: &BytesN<1952>,
    admin_nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:ROTATE_ADMIN:");
    let pk_hash = env.crypto().sha256(&new_admin_pq_pk.clone().into());
    msg.extend_from_slice(&pk_hash.to_array());
    append_u64_be(&mut msg, admin_nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_withdraw_payload(
    env: &Env,
    sub_id: u64,
    token: &Address,
    to: &MuxedAddress,
    amount: i128,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:WITHDRAW:");
    append_u64_be(&mut msg, sub_id);
    append_len_prefixed(&mut msg, &token.to_xdr(env));
    append_len_prefixed(&mut msg, &to.address().to_xdr(env));
    match to.id() {
        Some(mid) => {
            msg.extend_from_slice(&[1u8]);
            append_u64_be(&mut msg, mid);
        }
        None => {
            msg.extend_from_slice(&[0u8]);
            append_u64_be(&mut msg, 0u64);
        }
    }
    append_i128_be(&mut msg, amount);
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_internal_transfer_payload(
    env: &Env,
    from_sub_id: u64,
    to_sub_id: u64,
    token: &Address,
    amount: i128,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:INTERNAL:");
    append_u64_be(&mut msg, from_sub_id);
    append_u64_be(&mut msg, to_sub_id);
    append_len_prefixed(&mut msg, &token.to_xdr(env));
    append_i128_be(&mut msg, amount);
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_rotate_key_payload(
    env: &Env,
    sub_id: u64,
    new_pq_pk: &BytesN<1952>,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:ROTATE:");
    append_u64_be(&mut msg, sub_id);
    let pk_hash = env.crypto().sha256(&new_pq_pk.clone().into());
    msg.extend_from_slice(&pk_hash.to_array());
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_lockdown_payload(
    env: &Env,
    sub_id: u64,
    frozen: bool,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:LOCKDOWN:");
    append_u64_be(&mut msg, sub_id);
    msg.extend_from_slice(&[if frozen { 1u8 } else { 0u8 }]);
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_token_policy_payload(
    env: &Env,
    sub_id: u64,
    token: &Address,
    per_tx_limit: i128,
    daily_limit: i128,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:TOKEN_POLICY:");
    append_u64_be(&mut msg, sub_id);
    append_len_prefixed(&mut msg, &token.to_xdr(env));
    append_i128_be(&mut msg, per_tx_limit);
    append_i128_be(&mut msg, daily_limit);
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_credit_direct_payload(
    env: &Env,
    sub_id: u64,
    token: &Address,
    amount: i128,
    ledger_ref: &BytesN<32>,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:CREDIT_DIRECT:");
    append_u64_be(&mut msg, sub_id);
    append_len_prefixed(&mut msg, &token.to_xdr(env));
    append_i128_be(&mut msg, amount);
    msg.extend_from_slice(&ledger_ref.to_array());
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_auth_session_payload(
    env: &Env,
    sub_id: u64,
    ed25519_pk: &BytesN<32>,
    token: &Address,
    max_per_tx: i128,
    max_total: i128,
    expires_at: u64,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:AUTH_SESSION:");
    append_u64_be(&mut msg, sub_id);
    msg.extend_from_slice(&ed25519_pk.to_array());
    append_len_prefixed(&mut msg, &token.to_xdr(env));
    append_i128_be(&mut msg, max_per_tx);
    append_i128_be(&mut msg, max_total);
    append_u64_be(&mut msg, expires_at);
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_revoke_session_payload(
    env: &Env,
    sub_id: u64,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:REVOKE_SESSION:");
    append_u64_be(&mut msg, sub_id);
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_session_spend_payload(
    env: &Env,
    sub_id: u64,
    token: &Address,
    to: &MuxedAddress,
    amount: i128,
    session_epoch: u64,
    session_nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:SESSION_SPEND:");
    append_u64_be(&mut msg, sub_id);
    append_len_prefixed(&mut msg, &token.to_xdr(env));
    append_len_prefixed(&mut msg, &to.address().to_xdr(env));
    match to.id() {
        Some(mid) => {
            msg.extend_from_slice(&[1u8]);
            append_u64_be(&mut msg, mid);
        }
        None => {
            msg.extend_from_slice(&[0u8]);
            append_u64_be(&mut msg, 0u64);
        }
    }
    append_i128_be(&mut msg, amount);
    append_u64_be(&mut msg, session_epoch);
    append_u64_be(&mut msg, session_nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_batch_internal_payload(
    env: &Env,
    from_sub_id: u64,
    token: &Address,
    legs: &Vec<BatchTransferLeg>,
    nonce: u64,
    deadline: u64,
) -> Result<Bytes, VaultError> {
    let mut msg = init_domain_payload(env, b"QMUX:V1:BATCH_INTERNAL:");
    append_u64_be(&mut msg, from_sub_id);
    append_len_prefixed(&mut msg, &token.to_xdr(env));
    msg.extend_from_slice(&legs.len().to_be_bytes());
    for leg in legs.iter() {
        let to_sub_id = extract_vault_sub_id(env, &leg.to_muxed)?;
        append_u64_be(&mut msg, to_sub_id);
        append_i128_be(&mut msg, leg.amount);
    }
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    Ok(msg)
}

fn build_set_guardians_payload(
    env: &Env,
    sub_id: u64,
    guardian_pk_hashes: &Vec<BytesN<32>>,
    threshold: u32,
    timelock_seconds: u64,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:SET_GUARDIANS:");
    append_u64_be(&mut msg, sub_id);
    msg.extend_from_slice(&guardian_pk_hashes.len().to_be_bytes());
    for h in guardian_pk_hashes.iter() {
        msg.extend_from_slice(&h.to_array());
    }
    msg.extend_from_slice(&threshold.to_be_bytes());
    append_u64_be(&mut msg, timelock_seconds);
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_key_pop_payload(
    env: &Env,
    tag: &[u8],
    target_id: u64,
    new_pq_pk: &BytesN<1952>,
) -> Bytes {
    let mut msg = init_domain_payload(env, tag);
    append_u64_be(&mut msg, target_id);
    let pk_hash = env.crypto().sha256(&new_pq_pk.clone().into());
    msg.extend_from_slice(&pk_hash.to_array());
    msg
}

fn build_initiate_recovery_payload(
    env: &Env,
    sub_id: u64,
    new_pq_pk: &BytesN<1952>,
    sub_nonce: u64,
    recovery_nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:INIT_RECOVERY:");
    append_u64_be(&mut msg, sub_id);
    let new_hash = env.crypto().sha256(&new_pq_pk.clone().into());
    msg.extend_from_slice(&new_hash.to_array());
    append_u64_be(&mut msg, sub_nonce);
    append_u64_be(&mut msg, recovery_nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_cancel_recovery_payload(
    env: &Env,
    sub_id: u64,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V1:CANCEL_RECOVERY:");
    append_u64_be(&mut msg, sub_id);
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn verify_ml_dsa_65(
    env: &Env,
    public_key: &BytesN<1952>,
    message: &Bytes,
    signature: &BytesN<3309>,
) {
    let ctx = Bytes::from_slice(env, FIPS204_CONTEXT);
    // Native Stellar Protocol 30 CAP-87 host verification (panics on any invalid signature).
    env.crypto()
        .ml_dsa_65_verify(public_key, message, signature, &ctx);
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct QDayBountyFunded {
    #[topic]
    pub token: Address,
    pub from: Address,
    pub amount: i128,
    pub new_bounty: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct GlobalQDayTriggered {
    #[topic]
    pub token: Address,
    pub bounty_recipient: Address,
    pub bounty_paid: i128,
    pub ledger_sequence: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct HoneypotArmed {
    #[topic]
    pub sub_id: u64,
    pub decoy_pk: BytesN<32>,
    pub nonce: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct HoneypotBreachTrapped {
    #[topic]
    pub sub_id: u64,
    pub attacker_tag: String,
    pub session_killed: bool,
    pub trip_count: u32,
    pub ledger_sequence: u32,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MerkleBatchCommitted {
    #[topic]
    pub batch_id: u64,
    #[topic]
    pub from_sub_id: u64,
    #[topic]
    pub token: Address,
    pub merkle_root: BytesN<32>,
    pub total_amount: i128,
    pub leaf_count: u32,
    pub expires_at: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MerkleLeafClaimed {
    #[topic]
    pub batch_id: u64,
    pub leaf_index: u32,
    pub recipient: Address,
    pub amount: i128,
    pub remaining_amount: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct MerkleBatchReclaimed {
    #[topic]
    pub batch_id: u64,
    #[topic]
    pub from_sub_id: u64,
    pub reclaimed_amount: i128,
}

fn is_global_qday_active(env: &Env) -> bool {
    env.storage()
        .instance()
        .get(&DataKey::GlobalQDayMode)
        .unwrap_or(false)
}

fn is_p256_qday_mode_active(env: &Env) -> bool {
    env.storage()
        .instance()
        .get(&DataKey::P256QDayMode)
        .unwrap_or(false)
}

fn read_canary_pk(env: &Env) -> BytesN<32> {
    #[cfg(test)]
    if let Some(pk) = env
        .storage()
        .instance()
        .get::<_, BytesN<32>>(&soroban_sdk::symbol_short!("TCAN"))
    {
        return pk;
    }
    BytesN::from_array(env, &NUMS_QDAY_CANARY_PK)
}

fn read_p256_canary_pk(env: &Env) -> BytesN<65> {
    #[cfg(test)]
    if let Some(pk) = env
        .storage()
        .instance()
        .get::<_, BytesN<65>>(&soroban_sdk::symbol_short!("TP256"))
    {
        return pk;
    }
    BytesN::from_array(env, &NUMS_P256_QDAY_CANARY_PK)
}

fn bump_persistent(env: &Env, key: &DataKey) {
    env.storage()
        .persistent()
        .extend_ttl(key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);
}

fn read_qday_bounty(env: &Env, token: &Address) -> i128 {
    let key = DataKey::QDayBounty(token.clone());
    if let Some(val) = env.storage().persistent().get::<_, i128>(&key) {
        bump_persistent(env, &key);
        val
    } else {
        0
    }
}

fn write_qday_bounty(env: &Env, token: &Address, amount: i128) {
    let key = DataKey::QDayBounty(token.clone());
    env.storage().persistent().set(&key, &amount);
    bump_persistent(env, &key);
}

fn read_honeypot(env: &Env, sub_id: u64) -> Option<HoneypotConfig> {
    let key = DataKey::Honeypot(sub_id);
    if let Some(hp) = env.storage().persistent().get::<_, HoneypotConfig>(&key) {
        bump_persistent(env, &key);
        Some(hp)
    } else {
        None
    }
}

fn write_honeypot(env: &Env, sub_id: u64, hp: &HoneypotConfig) {
    let key = DataKey::Honeypot(sub_id);
    env.storage().persistent().set(&key, hp);
    bump_persistent(env, &key);
}

fn read_merkle_batch(env: &Env, batch_id: u64) -> Result<MerkleBatch, VaultError> {
    let key = DataKey::MerkleBatch(batch_id);
    let batch = env
        .storage()
        .persistent()
        .get::<_, MerkleBatch>(&key)
        .ok_or(VaultError::MerkleBatchNotFound)?;
    bump_persistent(env, &key);
    Ok(batch)
}

fn write_merkle_batch(env: &Env, batch: &MerkleBatch) {
    let key = DataKey::MerkleBatch(batch.batch_id);
    env.storage().persistent().set(&key, batch);
    bump_persistent(env, &key);
}

fn is_leaf_claimed(env: &Env, batch_id: u64, leaf_index: u32) -> bool {
    let bucket_idx = leaf_index / 128;
    let bit = 1u128 << (leaf_index % 128);
    let key = DataKey::MerkleClaimBucket(batch_id, bucket_idx);
    let mask = env.storage().persistent().get::<_, u128>(&key).unwrap_or(0);
    (mask & bit) != 0
}

fn mark_leaf_claimed(env: &Env, batch_id: u64, leaf_index: u32) {
    let bucket_idx = leaf_index / 128;
    let bit = 1u128 << (leaf_index % 128);
    let key = DataKey::MerkleClaimBucket(batch_id, bucket_idx);
    let mask = env.storage().persistent().get::<_, u128>(&key).unwrap_or(0);
    env.storage().persistent().set(&key, &(mask | bit));
    bump_persistent(env, &key);
}

fn build_qday_proof_payload(env: &Env, bounty_recipient: &Address) -> Bytes {
    // Binds bounty_recipient to prevent mempool front-running of a Proof-of-Shor submission.
    let mut msg = init_domain_payload(env, b"QMUX:V3:QDAY_SHOR_PROOF:");
    append_len_prefixed(&mut msg, &bounty_recipient.to_xdr(env));
    msg
}

fn build_p256_qday_proof_payload(env: &Env, bounty_recipient: &Address) -> Bytes {
    // Domain-separated P-256 Proof-of-Shor payload bound to bounty_recipient.
    let mut msg = init_domain_payload(env, b"QMUX:V4:P256_QDAY_SHOR_PROOF:");
    append_len_prefixed(&mut msg, &bounty_recipient.to_xdr(env));
    msg
}

fn build_arm_honeypot_payload(
    env: &Env,
    sub_id: u64,
    decoy_pk: &BytesN<32>,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V3:ARM_HONEYPOT:");
    append_u64_be(&mut msg, sub_id);
    msg.extend_from_slice(&decoy_pk.to_array());
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn build_honeypot_trap_payload(env: &Env, sub_id: u64, attacker_tag: &String) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V3:HONEYPOT_TRAP:");
    append_u64_be(&mut msg, sub_id);
    append_len_prefixed(&mut msg, &attacker_tag.to_xdr(env));
    msg
}

fn build_merkle_batch_payload(
    env: &Env,
    from_sub_id: u64,
    token: &Address,
    merkle_root: &BytesN<32>,
    total_amount: i128,
    leaf_count: u32,
    expires_at: u64,
    nonce: u64,
    deadline: u64,
) -> Bytes {
    let mut msg = init_domain_payload(env, b"QMUX:V3:MERKLE_BATCH:");
    append_u64_be(&mut msg, from_sub_id);
    append_len_prefixed(&mut msg, &token.to_xdr(env));
    msg.extend_from_slice(&merkle_root.to_array());
    append_i128_be(&mut msg, total_amount);
    msg.extend_from_slice(&leaf_count.to_be_bytes());
    append_u64_be(&mut msg, expires_at);
    append_u64_be(&mut msg, nonce);
    append_u64_be(&mut msg, deadline);
    msg
}

fn compute_merkle_leaf_hash(
    env: &Env,
    batch_id: u64,
    leaf_index: u32,
    recipient: &MuxedAddress,
    amount: i128,
) -> BytesN<32> {
    // Domain prefix 0x00 separates leaves from 0x01 internal nodes (immune to second-preimage).
    let mut data = Bytes::new(env);
    data.push_back(0x00);
    data.extend_from_slice(b"QMUX:V3:MERKLE_LEAF:");
    data.extend_from_slice(&env.ledger().network_id().to_array());
    append_len_prefixed(&mut data, &env.current_contract_address().to_xdr(env));
    append_u64_be(&mut data, batch_id);
    data.extend_from_slice(&leaf_index.to_be_bytes());
    append_len_prefixed(&mut data, &recipient.to_xdr(env));
    append_i128_be(&mut data, amount);
    env.crypto().sha256(&data).into()
}

fn verify_merkle_proof(
    env: &Env,
    leaf_hash: &BytesN<32>,
    leaf_index: u32,
    proof: &Vec<BytesN<32>>,
    expected_root: &BytesN<32>,
) -> bool {
    let mut cur = leaf_hash.clone();
    let mut idx = leaf_index;
    for sibling in proof.iter() {
        let mut node = Bytes::new(env);
        node.push_back(0x01);
        if (idx & 1) == 0 {
            node.extend_from_slice(&cur.to_array());
            node.extend_from_slice(&sibling.to_array());
        } else {
            node.extend_from_slice(&sibling.to_array());
            node.extend_from_slice(&cur.to_array());
        }
        cur = env.crypto().sha256(&node).into();
        idx >>= 1;
    }
    idx == 0 && &cur == expected_root
}

#[contract]
pub struct QuantumMux;

#[contractimpl]
impl QuantumMux {
    /// Initializes the QuantumMux Omnibus Vault with a post-quantum ML-DSA-65 admin key.
    pub fn __constructor(env: Env, admin_pq_pk: BytesN<1952>) {
        env.storage().instance().set(&DataKey::AdminPk, &admin_pq_pk);
        env.storage().instance().set(&DataKey::AdminNonce, &0u64);
        env.storage().instance().set(&DataKey::SubAccountCount, &0u64);
        env.storage()
            .instance()
            .set(&DataKey::TotalPqVerifications, &0u64);
        env.storage()
            .instance()
            .set(&DataKey::TotalMuxedDeposits, &0u64);
        env.storage()
            .instance()
            .set(&DataKey::TotalInternalClearings, &0u64);
        env.storage()
            .instance()
            .set(&DataKey::TotalSessionSpends, &0u64);
        bump_instance(&env);
    }

    /// Deterministically derives a collision-resistant, front-run-impossible 64-bit `W...`
    /// sub-account ID directly from `sha256(pq_pk)[0..8]`.
    pub fn derive_sub_id(env: Env, pq_pk: BytesN<1952>) -> u64 {
        compute_derived_sub_id(&env, &pq_pk)
    }

    /// Permissionless, front-run-proof self-registration for a virtual `W...` sub-account.
    /// `sub_id` is cryptographically derived from `sha256(pq_pk)` and requires a live NIST
    /// FIPS-204 ML-DSA-65 Proof-of-Possession signature (`pop_sig`), preventing squatting & rogue keys.
    pub fn register_self_pq(
        env: Env,
        label: String,
        pq_pk: BytesN<1952>,
        pop_sig: BytesN<3309>,
    ) -> Result<SubAccount, VaultError> {
        bump_instance(&env);
        if label.len() == 0 || label.len() > 64 {
            return Err(VaultError::InvalidLabel);
        }
        let sub_id = compute_derived_sub_id(&env, &pq_pk);
        let key = DataKey::SubAccount(sub_id);
        if env.storage().persistent().has(&key) {
            return Err(VaultError::SubAccountAlreadyExists);
        }

        let pop_msg = build_register_self_payload(&env, sub_id, &label, &pq_pk);
        verify_ml_dsa_65(&env, &pq_pk, &pop_msg, &pop_sig);

        let now = env.ledger().timestamp();
        let sub = SubAccount {
            sub_id,
            label: label.clone(),
            pq_pk,
            nonce: 0,
            frozen: false,
            created_at: now,
            total_withdrawals: 0,
            total_internal_transfers: 0,
        };
        write_sub_account(&env, &sub);
        increment_instance_counter(&env, &DataKey::SubAccountCount)?;
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        SubAccountRegistered {
            sub_id,
            label,
            managed: false,
        }
        .publish(&env);

        Ok(sub)
    }

    /// Institutional / exchange managed sub-account registration for custom sequential `sub_id`s
    /// (e.g., 1001, 1002...). Requires BOTH admin ML-DSA-65 authorization (preventing squatting)
    /// AND owner ML-DSA-65 Proof-of-Possession (`pop_sig`, preventing rogue keys).
    pub fn register_managed_sub(
        env: Env,
        sub_id: u64,
        label: String,
        pq_pk: BytesN<1952>,
        pop_sig: BytesN<3309>,
        admin_nonce: u64,
        deadline: u64,
        admin_sig: BytesN<3309>,
    ) -> Result<SubAccount, VaultError> {
        bump_instance(&env);
        if sub_id == 0 || sub_id >= DERIVED_SUB_ID_FLAG {
            return Err(VaultError::InvalidSubAccountId);
        }
        if label.len() == 0 || label.len() > 64 {
            return Err(VaultError::InvalidLabel);
        }
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        let expected_admin_nonce: u64 = env
            .storage()
            .instance()
            .get(&DataKey::AdminNonce)
            .unwrap_or(0);
        if admin_nonce != expected_admin_nonce {
            return Err(VaultError::InvalidNonce);
        }
        let key = DataKey::SubAccount(sub_id);
        if env.storage().persistent().has(&key) {
            return Err(VaultError::SubAccountAlreadyExists);
        }

        // Verify vault admin ML-DSA-65 authorization (binds sub_id + label + pq_pk + admin_nonce + deadline)
        let admin_pk: BytesN<1952> = env.storage().instance().get(&DataKey::AdminPk).unwrap();
        let admin_msg =
            build_register_managed_admin_payload(&env, sub_id, &label, &pq_pk, admin_nonce, deadline);
        verify_ml_dsa_65(&env, &admin_pk, &admin_msg, &admin_sig);

        // Verify sub-account owner Proof-of-Possession (binds label + sub_id + pq_pk)
        let pop_msg = build_register_self_payload(&env, sub_id, &label, &pq_pk);
        verify_ml_dsa_65(&env, &pq_pk, &pop_msg, &pop_sig);

        let next_admin_nonce = expected_admin_nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        env.storage()
            .instance()
            .set(&DataKey::AdminNonce, &next_admin_nonce);

        let now = env.ledger().timestamp();
        let sub = SubAccount {
            sub_id,
            label: label.clone(),
            pq_pk,
            nonce: 0,
            frozen: false,
            created_at: now,
            total_withdrawals: 0,
            total_internal_transfers: 0,
        };
        write_sub_account(&env, &sub);
        increment_instance_counter(&env, &DataKey::SubAccountCount)?;
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        SubAccountRegistered {
            sub_id,
            label,
            managed: true,
        }
        .publish(&env);

        Ok(sub)
    }

    /// Rotates the omnibus vault's ML-DSA-65 admin key, authorized by the current admin key
    /// AND verified by Proof-of-Possession (`new_admin_pop_sig`) under `new_admin_pq_pk`
    /// so a corrupted/rogue key can NEVER permanently brick vault administration.
    pub fn rotate_admin_pq_key(
        env: Env,
        new_admin_pq_pk: BytesN<1952>,
        new_admin_pop_sig: BytesN<3309>,
        admin_nonce: u64,
        deadline: u64,
        current_admin_sig: BytesN<3309>,
    ) -> Result<(), VaultError> {
        bump_instance(&env);
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        let expected_nonce: u64 = env
            .storage()
            .instance()
            .get(&DataKey::AdminNonce)
            .unwrap_or(0);
        if admin_nonce != expected_nonce {
            return Err(VaultError::InvalidNonce);
        }
        let current_pk: BytesN<1952> = env.storage().instance().get(&DataKey::AdminPk).unwrap();
        if new_admin_pq_pk == current_pk {
            return Err(VaultError::IdenticalKeyRotation);
        }

        let payload = build_rotate_admin_payload(&env, &new_admin_pq_pk, admin_nonce, deadline);
        verify_ml_dsa_65(&env, &current_pk, &payload, &current_admin_sig);

        // Audit v2.2 Fix (QM-CRIT-3): Mandatory ML-DSA-65 Proof-of-Possession on new admin key.
        let pop_msg = build_key_pop_payload(&env, b"QMUX:V2:POP_ADMIN:", 0, &new_admin_pq_pk);
        verify_ml_dsa_65(&env, &new_admin_pq_pk, &pop_msg, &new_admin_pop_sig);

        let next_nonce = expected_nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        env.storage()
            .instance()
            .set(&DataKey::AdminPk, &new_admin_pq_pk);
        env.storage()
            .instance()
            .set(&DataKey::AdminNonce, &next_nonce);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        AdminPqKeyRotated { admin_nonce }.publish(&env);
        Ok(())
    }

    /// Atomically deposits SEP-41 / SAC tokens into a virtual sub-account via a real CAP-84
    /// `W...` MuxedAddress, emitting canonical `to_muxed_id` transfer events on Stellar and
    /// verifying exact custody delta (rejecting fee-on-transfer/rebasing tokens).
    pub fn deposit_muxed(
        env: Env,
        from: Address,
        to_muxed: MuxedAddress,
        token: Address,
        amount: i128,
    ) -> Result<i128, VaultError> {
        bump_instance(&env);
        if amount <= 0 {
            return Err(VaultError::InvalidAmount);
        }
        let vault_addr = env.current_contract_address();
        if from == vault_addr {
            return Err(VaultError::SelfTransferNotAllowed);
        }
        from.require_auth();

        let sub_id = extract_vault_sub_id(&env, &to_muxed)?;
        let _ = read_sub_account(&env, sub_id)?;

        let tc = token::Client::new(&env, &token);
        let before = tc.balance(&vault_addr);

        // Executes real CAP-84 MuxedAddress (`W...`) token transfer on SAC / SEP-41.
        tc.transfer(&from, &to_muxed, &amount);

        let after = tc.balance(&vault_addr);
        let delta = after
            .checked_sub(before)
            .ok_or(VaultError::ArithmeticOverflow)?;
        if delta != amount {
            return Err(VaultError::CustodyDeltaMismatch);
        }

        let prev_bal = read_sub_balance(&env, sub_id, &token);
        let new_bal = prev_bal
            .checked_add(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;
        let prev_total = read_total_accounted(&env, &token);
        let new_total = prev_total
            .checked_add(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;

        write_sub_balance(&env, sub_id, &token, new_bal);
        write_total_accounted(&env, &token, new_total);
        increment_instance_counter(&env, &DataKey::TotalMuxedDeposits)?;

        MuxedDepositRecorded {
            sub_id,
            token,
            from,
            amount,
            new_balance: new_bal,
        }
        .publish(&env);

        Ok(new_bal)
    }

    /// Attributes an out-of-band direct SAC `W...` deposit to `sub_id`, authorized by the
    /// vault's post-quantum ML-DSA-65 admin key. Strictly bounded by
    /// `amount <= live_balance - total_accounted` so phantom balance minting is impossible.
    pub fn credit_direct_muxed_deposit(
        env: Env,
        sub_id: u64,
        token: Address,
        amount: i128,
        ledger_ref: BytesN<32>,
        nonce: u64,
        deadline: u64,
        admin_sig: BytesN<3309>,
    ) -> Result<i128, VaultError> {
        bump_instance(&env);
        if amount <= 0 {
            return Err(VaultError::InvalidAmount);
        }
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        let expected_nonce: u64 = env
            .storage()
            .instance()
            .get(&DataKey::AdminNonce)
            .unwrap_or(0);
        if nonce != expected_nonce {
            return Err(VaultError::InvalidNonce);
        }
        let ref_key = DataKey::AttributedRef(ledger_ref.clone());
        if env.storage().persistent().has(&ref_key) {
            return Err(VaultError::DuplicateLedgerRef);
        }
        let _ = read_sub_account(&env, sub_id)?;

        let admin_pk: BytesN<1952> = env.storage().instance().get(&DataKey::AdminPk).unwrap();
        let payload =
            build_credit_direct_payload(&env, sub_id, &token, amount, &ledger_ref, nonce, deadline);
        verify_ml_dsa_65(&env, &admin_pk, &payload, &admin_sig);

        // Hard Solvency Bound: can NEVER attribute more than actual unattributed surplus on-chain.
        let tc = token::Client::new(&env, &token);
        let live_bal = tc.balance(&env.current_contract_address());
        let accounted = read_total_accounted(&env, &token);
        let surplus = live_bal
            .checked_sub(accounted)
            .ok_or(VaultError::ArithmeticOverflow)?;
        if amount > surplus {
            return Err(VaultError::ExceedsUnattributedSurplus);
        }

        let new_admin_nonce = expected_nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        env.storage()
            .instance()
            .set(&DataKey::AdminNonce, &new_admin_nonce);
        env.storage().persistent().set(&ref_key, &true);
        env.storage()
            .persistent()
            .extend_ttl(&ref_key, PERSISTENT_TTL_THRESHOLD, PERSISTENT_TTL_BUMP);

        let new_bal = read_sub_balance(&env, sub_id, &token)
            .checked_add(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;
        let new_total = accounted
            .checked_add(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;

        write_sub_balance(&env, sub_id, &token, new_bal);
        write_total_accounted(&env, &token, new_total);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;
        increment_instance_counter(&env, &DataKey::TotalMuxedDeposits)?;

        DirectMuxedDepositAttributed {
            sub_id,
            token,
            amount,
            ledger_ref,
            new_balance: new_bal,
        }
        .publish(&env);

        Ok(new_bal)
    }

    /// Executes a post-quantum withdrawal from virtual sub-account `sub_id` authorized strictly
    /// by native Protocol 30 CAP-87 `ml_dsa_65_verify`. Enforces per-token spend limits & CEI.
    pub fn withdraw_pq(
        env: Env,
        sub_id: u64,
        token: Address,
        to: MuxedAddress,
        amount: i128,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<i128, VaultError> {
        bump_instance(&env);
        if amount <= 0 {
            return Err(VaultError::InvalidAmount);
        }
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        if to.address() == env.current_contract_address() {
            return Err(VaultError::SelfTransferNotAllowed);
        }

        let mut sub = read_sub_account(&env, sub_id)?;
        if sub.frozen {
            return Err(VaultError::SubAccountFrozen);
        }
        if nonce != sub.nonce {
            return Err(VaultError::InvalidNonce);
        }

        let payload = build_withdraw_payload(&env, sub_id, &token, &to, amount, nonce, deadline);
        verify_ml_dsa_65(&env, &sub.pq_pk, &payload, &pq_sig);

        let prev_bal = read_sub_balance(&env, sub_id, &token);
        if amount > prev_bal {
            return Err(VaultError::InsufficientBalance);
        }
        // Per-token spend limit check (XLM limits never collide with USDC or RWA limits).
        check_and_record_token_spend(&env, sub_id, &token, amount)?;

        let new_bal = prev_bal
            .checked_sub(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;
        let prev_total = read_total_accounted(&env, &token);
        let new_total = prev_total
            .checked_sub(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;

        // Checks-Effects-Interactions: commit all state mutations BEFORE external token transfer.
        sub.nonce = sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        sub.total_withdrawals = sub
            .total_withdrawals
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        write_sub_balance(&env, sub_id, &token, new_bal);
        write_total_accounted(&env, &token, new_total);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        // Audit v2.3 Fix (QM-R3-CRIT-1): Verify exact outbound custody delta on withdrawals!
        let vault_addr = env.current_contract_address();
        let tc = token::Client::new(&env, &token);
        let bal_before = tc.balance(&vault_addr);
        tc.transfer(&vault_addr, &to, &amount);
        let bal_after = tc.balance(&vault_addr);
        let delta = bal_before
            .checked_sub(bal_after)
            .ok_or(VaultError::ArithmeticOverflow)?;
        if delta != amount || bal_after < new_total {
            return Err(VaultError::CustodyDeltaMismatch);
        }

        PqWithdrawalSettled {
            sub_id,
            token,
            to: to.address(),
            to_muxed_id: to.id(),
            amount,
            nonce,
            remaining_balance: new_bal,
        }
        .publish(&env);

        Ok(new_bal)
    }

    /// Zero-rent instant post-quantum clearing between two CAP-84 `W...` sub-accounts inside
    /// the same omnibus vault, preserving exact total solvency (`total_accounted` invariant).
    pub fn transfer_internal_pq(
        env: Env,
        from_sub_id: u64,
        to_muxed: MuxedAddress,
        token: Address,
        amount: i128,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<(i128, i128), VaultError> {
        bump_instance(&env);
        if amount <= 0 {
            return Err(VaultError::InvalidAmount);
        }
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        let to_sub_id = extract_vault_sub_id(&env, &to_muxed)?;
        if from_sub_id == to_sub_id {
            return Err(VaultError::SelfTransferNotAllowed);
        }

        let mut from_sub = read_sub_account(&env, from_sub_id)?;
        let _ = read_sub_account(&env, to_sub_id)?;
        if from_sub.frozen {
            return Err(VaultError::SubAccountFrozen);
        }
        if nonce != from_sub.nonce {
            return Err(VaultError::InvalidNonce);
        }

        let payload = build_internal_transfer_payload(
            &env,
            from_sub_id,
            to_sub_id,
            &token,
            amount,
            nonce,
            deadline,
        );
        verify_ml_dsa_65(&env, &from_sub.pq_pk, &payload, &pq_sig);

        let from_bal = read_sub_balance(&env, from_sub_id, &token);
        if amount > from_bal {
            return Err(VaultError::InsufficientBalance);
        }
        check_and_record_token_spend(&env, from_sub_id, &token, amount)?;

        let new_from_bal = from_bal
            .checked_sub(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;
        let to_bal = read_sub_balance(&env, to_sub_id, &token);
        let new_to_bal = to_bal
            .checked_add(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;

        from_sub.nonce = from_sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        from_sub.total_internal_transfers = from_sub
            .total_internal_transfers
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;

        write_sub_account(&env, &from_sub);
        write_sub_balance(&env, from_sub_id, &token, new_from_bal);
        write_sub_balance(&env, to_sub_id, &token, new_to_bal);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;
        increment_instance_counter(&env, &DataKey::TotalInternalClearings)?;

        InternalPqTransferSettled {
            from_sub_id,
            to_sub_id,
            token,
            amount,
            nonce,
        }
        .publish(&env);

        Ok((new_from_bal, new_to_bal))
    }

    /// Rotates a sub-account's NIST FIPS-204 ML-DSA-65 public key, authorized by its current PQ key
    /// AND verified by Proof-of-Possession (`new_pq_pop_sig`) under `new_pq_pk`.
    /// Automatically cancels any stale pending recovery AND revokes any active Ed25519 session key!
    pub fn rotate_pq_key(
        env: Env,
        sub_id: u64,
        new_pq_pk: BytesN<1952>,
        new_pq_pop_sig: BytesN<3309>,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<(), VaultError> {
        bump_instance(&env);
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        let mut sub = read_sub_account(&env, sub_id)?;
        if sub.frozen {
            return Err(VaultError::SubAccountFrozen);
        }
        if nonce != sub.nonce {
            return Err(VaultError::InvalidNonce);
        }
        if new_pq_pk == sub.pq_pk {
            return Err(VaultError::IdenticalKeyRotation);
        }

        let payload = build_rotate_key_payload(&env, sub_id, &new_pq_pk, nonce, deadline);
        verify_ml_dsa_65(&env, &sub.pq_pk, &payload, &pq_sig);

        // Audit v2.2 Fix (QM-CRIT-3): Mandatory Proof-of-Possession prevents bricking sub-account.
        let pop_msg = build_key_pop_payload(&env, b"QMUX:V2:POP_SUB:", sub_id, &new_pq_pk);
        verify_ml_dsa_65(&env, &new_pq_pk, &pop_msg, &new_pq_pop_sig);

        sub.pq_pk = new_pq_pk;
        sub.nonce = sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        // Audit v2.1 Fix A: Rotating the master PQ key automatically cancels any stale pending recovery.
        remove_recovery(&env, sub_id);
        // Audit v2.2 Fix (QM-CRIT-2): Automatically revoke any active Ed25519 operational session key
        // on master PQ key rotation so a prior compromised or previous-owner session cannot keep draining!
        if let Some(mut sess) = read_session(&env, sub_id) {
            sess.revoked = true;
            write_session(&env, sub_id, &sess);
        }
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        PqKeyRotated { sub_id, nonce }.publish(&env);
        Ok(())
    }

    /// Freezes or unfreezes a sub-account immediately using its ML-DSA-65 key (Quantum Lockdown).
    pub fn set_lockdown(
        env: Env,
        sub_id: u64,
        frozen: bool,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<(), VaultError> {
        bump_instance(&env);
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        let mut sub = read_sub_account(&env, sub_id)?;
        if nonce != sub.nonce {
            return Err(VaultError::InvalidNonce);
        }

        let payload = build_lockdown_payload(&env, sub_id, frozen, nonce, deadline);
        verify_ml_dsa_65(&env, &sub.pq_pk, &payload, &pq_sig);

        sub.frozen = frozen;
        sub.nonce = sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        LockdownUpdated {
            sub_id,
            frozen,
            nonce,
        }
        .publish(&env);
        Ok(())
    }

    /// Sets per-tx and rolling 24h daily spend limits strictly for `(sub_id, token)`.
    pub fn update_token_policy_pq(
        env: Env,
        sub_id: u64,
        token: Address,
        per_tx_limit: i128,
        daily_limit: i128,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<(), VaultError> {
        bump_instance(&env);
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        validate_limits(per_tx_limit, daily_limit)?;
        let mut sub = read_sub_account(&env, sub_id)?;
        if sub.frozen {
            return Err(VaultError::SubAccountFrozen);
        }
        if nonce != sub.nonce {
            return Err(VaultError::InvalidNonce);
        }

        let payload = build_token_policy_payload(
            &env,
            sub_id,
            &token,
            per_tx_limit,
            daily_limit,
            nonce,
            deadline,
        );
        verify_ml_dsa_65(&env, &sub.pq_pk, &payload, &pq_sig);

        let mut pol = read_token_policy(&env, sub_id, &token);
        pol.per_tx_limit = per_tx_limit;
        pol.daily_limit = daily_limit;
        write_token_policy(&env, sub_id, &token, &pol);

        sub.nonce = sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        TokenPolicyUpdated {
            sub_id,
            token,
            per_tx_limit,
            daily_limit,
            nonce,
        }
        .publish(&env);
        Ok(())
    }

    /// Authorizes (or replaces) a scoped Ed25519 operational session key for `sub_id`,
    /// strictly governed by the sub-account's Master NIST FIPS-204 ML-DSA-65 key.
    pub fn authorize_session_pq(
        env: Env,
        sub_id: u64,
        ed25519_pk: BytesN<32>,
        token: Address,
        max_per_tx: i128,
        max_total: i128,
        expires_at: u64,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<SessionKey, VaultError> {
        bump_instance(&env);
        if is_global_qday_active(&env) {
            return Err(VaultError::GlobalQDayActive);
        }
        let now = env.ledger().timestamp();
        if now > deadline {
            return Err(VaultError::SignatureExpired);
        }
        if max_per_tx <= 0 || max_total <= 0 || max_per_tx > max_total || expires_at <= now {
            return Err(VaultError::InvalidSessionConfig);
        }
        let mut sub = read_sub_account(&env, sub_id)?;
        if sub.frozen {
            return Err(VaultError::SubAccountFrozen);
        }
        if nonce != sub.nonce {
            return Err(VaultError::InvalidNonce);
        }

        let payload = build_auth_session_payload(
            &env,
            sub_id,
            &ed25519_pk,
            &token,
            max_per_tx,
            max_total,
            expires_at,
            nonce,
            deadline,
        );
        verify_ml_dsa_65(&env, &sub.pq_pk, &payload, &pq_sig);

        // Audit v2.1 Fix B: Monotonic session epoch prevents cross-session replay even if the
        // exact same Ed25519 key is later re-authorized before an older spend deadline expires.
        let next_epoch = match read_session(&env, sub_id) {
            Some(prev) => prev.epoch.checked_add(1).ok_or(VaultError::ArithmeticOverflow)?,
            None => 1,
        };
        let session = SessionKey {
            ed25519_pk: ed25519_pk.clone(),
            token: token.clone(),
            max_per_tx,
            max_total,
            spent: 0,
            epoch: next_epoch,
            nonce: 0,
            expires_at,
            revoked: false,
        };
        write_session(&env, sub_id, &session);

        sub.nonce = sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        SessionAuthorized {
            sub_id,
            token,
            ed25519_pk,
            max_per_tx,
            max_total,
            expires_at,
            nonce,
        }
        .publish(&env);

        Ok(session)
    }

    /// Executes a high-frequency operational withdrawal using a delegated Ed25519 session key.
    /// Bounded by session `token`, `max_per_tx`, `max_total`, `expires_at`, `!revoked`,
    /// `!sub.frozen`, AND the sub-account's per-token policy.
    pub fn spend_session_ed25519(
        env: Env,
        sub_id: u64,
        token: Address,
        to: MuxedAddress,
        amount: i128,
        session_nonce: u64,
        deadline: u64,
        ed_sig: BytesN<64>,
    ) -> Result<i128, VaultError> {
        bump_instance(&env);
        if is_global_qday_active(&env) {
            return Err(VaultError::GlobalQDayActive);
        }
        if amount <= 0 {
            return Err(VaultError::InvalidAmount);
        }
        let now = env.ledger().timestamp();
        if now > deadline {
            return Err(VaultError::SignatureExpired);
        }
        if to.address() == env.current_contract_address() {
            return Err(VaultError::SelfTransferNotAllowed);
        }

        let mut sub = read_sub_account(&env, sub_id)?;
        if sub.frozen {
            return Err(VaultError::SubAccountFrozen);
        }

        let mut session = read_session(&env, sub_id).ok_or(VaultError::SessionNotFound)?;
        if session.revoked {
            return Err(VaultError::SessionRevoked);
        }
        if now > session.expires_at {
            return Err(VaultError::SessionExpired);
        }
        if session.token != token {
            return Err(VaultError::SessionTokenMismatch);
        }
        if session_nonce != session.nonce {
            return Err(VaultError::InvalidNonce);
        }
        if amount > session.max_per_tx {
            return Err(VaultError::SessionLimitExceeded);
        }
        let next_session_spent = session
            .spent
            .checked_add(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;
        if next_session_spent > session.max_total {
            return Err(VaultError::SessionLimitExceeded);
        }

        let payload = build_session_spend_payload(
            &env,
            sub_id,
            &token,
            &to,
            amount,
            session.epoch,
            session_nonce,
            deadline,
        );
        env.crypto()
            .ed25519_verify(&session.ed25519_pk, &payload, &ed_sig);

        let prev_bal = read_sub_balance(&env, sub_id, &token);
        if amount > prev_bal {
            return Err(VaultError::InsufficientBalance);
        }
        check_and_record_token_spend(&env, sub_id, &token, amount)?;

        let new_bal = prev_bal
            .checked_sub(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;
        let prev_total = read_total_accounted(&env, &token);
        let new_total = prev_total
            .checked_sub(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;

        // Checks-Effects-Interactions: commit state before external token transfer.
        session.spent = next_session_spent;
        session.nonce = session
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_session(&env, sub_id, &session);

        sub.total_withdrawals = sub
            .total_withdrawals
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        write_sub_balance(&env, sub_id, &token, new_bal);
        write_total_accounted(&env, &token, new_total);
        increment_instance_counter(&env, &DataKey::TotalSessionSpends)?;

        // Audit v2.3 Fix (QM-R3-CRIT-1): Verify exact outbound custody delta on session spends!
        let vault_addr = env.current_contract_address();
        let tc = token::Client::new(&env, &token);
        let bal_before = tc.balance(&vault_addr);
        tc.transfer(&vault_addr, &to, &amount);
        let bal_after = tc.balance(&vault_addr);
        let delta = bal_before
            .checked_sub(bal_after)
            .ok_or(VaultError::ArithmeticOverflow)?;
        if delta != amount || bal_after < new_total {
            return Err(VaultError::CustodyDeltaMismatch);
        }

        SessionSpendSettled {
            sub_id,
            token,
            to: to.address(),
            to_muxed_id: to.id(),
            amount,
            session_nonce,
            session_spent: next_session_spent,
            remaining_balance: new_bal,
        }
        .publish(&env);

        Ok(new_bal)
    }

    /// 1-TX Post-Quantum Kill Switch: permanently revokes a compromised Ed25519 session key
    /// using the sub-account's Master ML-DSA-65 key (works even during lockdown).
    pub fn revoke_session_pq(
        env: Env,
        sub_id: u64,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<(), VaultError> {
        bump_instance(&env);
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        let mut sub = read_sub_account(&env, sub_id)?;
        if nonce != sub.nonce {
            return Err(VaultError::InvalidNonce);
        }
        let mut session = read_session(&env, sub_id).ok_or(VaultError::SessionNotFound)?;

        let payload = build_revoke_session_payload(&env, sub_id, nonce, deadline);
        verify_ml_dsa_65(&env, &sub.pq_pk, &payload, &pq_sig);

        session.revoked = true;
        write_session(&env, sub_id, &session);

        sub.nonce = sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        SessionRevoked {
            sub_id,
            ed25519_pk: session.ed25519_pk,
            nonce,
        }
        .publish(&env);

        Ok(())
    }

    /// Amortized Post-Quantum Batch Clearing: executes up to 16 internal CAP-84 `W...`
    /// sub-account transfers under ONE single 3,309-byte NIST FIPS-204 ML-DSA-65 signature,
    /// compressing post-quantum signature overhead down to ~206 bytes/recipient while keeping
    /// the omnibus vault's total solvency invariant mathematically exact.
    pub fn batch_transfer_internal_pq(
        env: Env,
        from_sub_id: u64,
        token: Address,
        legs: Vec<BatchTransferLeg>,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<i128, VaultError> {
        bump_instance(&env);
        let leg_count = legs.len();
        if leg_count == 0 || leg_count > MAX_BATCH_LEGS {
            return Err(VaultError::InvalidBatch);
        }
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }

        let mut from_sub = read_sub_account(&env, from_sub_id)?;
        if from_sub.frozen {
            return Err(VaultError::SubAccountFrozen);
        }
        if nonce != from_sub.nonce {
            return Err(VaultError::InvalidNonce);
        }

        let mut total_amount: i128 = 0;
        for leg in legs.iter() {
            if leg.amount <= 0 {
                return Err(VaultError::InvalidAmount);
            }
            let to_sub_id = extract_vault_sub_id(&env, &leg.to_muxed)?;
            if to_sub_id == from_sub_id {
                return Err(VaultError::SelfTransferNotAllowed);
            }
            let _ = read_sub_account(&env, to_sub_id)?;
            total_amount = total_amount
                .checked_add(leg.amount)
                .ok_or(VaultError::ArithmeticOverflow)?;
        }

        let payload =
            build_batch_internal_payload(&env, from_sub_id, &token, &legs, nonce, deadline)?;
        verify_ml_dsa_65(&env, &from_sub.pq_pk, &payload, &pq_sig);

        let from_bal = read_sub_balance(&env, from_sub_id, &token);
        if total_amount > from_bal {
            return Err(VaultError::InsufficientBalance);
        }
        check_and_record_token_spend(&env, from_sub_id, &token, total_amount)?;

        let new_from_bal = from_bal
            .checked_sub(total_amount)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_balance(&env, from_sub_id, &token, new_from_bal);

        for leg in legs.iter() {
            let to_sub_id = extract_vault_sub_id(&env, &leg.to_muxed)?;
            let to_bal = read_sub_balance(&env, to_sub_id, &token);
            let new_to_bal = to_bal
                .checked_add(leg.amount)
                .ok_or(VaultError::ArithmeticOverflow)?;
            write_sub_balance(&env, to_sub_id, &token, new_to_bal);
        }

        from_sub.nonce = from_sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        from_sub.total_internal_transfers = from_sub
            .total_internal_transfers
            .checked_add(leg_count)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &from_sub);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        let prev_clearings: u64 = env
            .storage()
            .instance()
            .get(&DataKey::TotalInternalClearings)
            .unwrap_or(0);
        let next_clearings = prev_clearings
            .checked_add(leg_count as u64)
            .ok_or(VaultError::ArithmeticOverflow)?;
        env.storage()
            .instance()
            .set(&DataKey::TotalInternalClearings, &next_clearings);

        BatchPqClearingSettled {
            from_sub_id,
            token,
            leg_count,
            total_amount,
            nonce,
        }
        .publish(&env);

        Ok(new_from_bal)
    }

    /// Configures an M-of-N Post-Quantum Guardian set (SHA-256 hashes of guardian ML-DSA-65
    /// public keys) and timelock for institutional key recovery on `sub_id`.
    pub fn set_guardians_pq(
        env: Env,
        sub_id: u64,
        guardian_pk_hashes: Vec<BytesN<32>>,
        threshold: u32,
        timelock_seconds: u64,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<GuardianConfig, VaultError> {
        bump_instance(&env);
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        let g_len = guardian_pk_hashes.len();
        if g_len == 0
            || g_len > MAX_GUARDIANS
            || threshold == 0
            || threshold > g_len
            || timelock_seconds < MIN_RECOVERY_TIMELOCK_SECONDS
        {
            return Err(VaultError::InvalidGuardianConfig);
        }
        // Reject duplicate guardian hashes so M-of-N threshold cannot be bypassed.
        for i in 0..g_len {
            let hi = guardian_pk_hashes.get(i).unwrap();
            for j in (i + 1)..g_len {
                if hi == guardian_pk_hashes.get(j).unwrap() {
                    return Err(VaultError::InvalidGuardianConfig);
                }
            }
        }

        let mut sub = read_sub_account(&env, sub_id)?;
        if sub.frozen {
            return Err(VaultError::SubAccountFrozen);
        }
        if nonce != sub.nonce {
            return Err(VaultError::InvalidNonce);
        }

        let payload = build_set_guardians_payload(
            &env,
            sub_id,
            &guardian_pk_hashes,
            threshold,
            timelock_seconds,
            nonce,
            deadline,
        );
        verify_ml_dsa_65(&env, &sub.pq_pk, &payload, &pq_sig);

        let cfg = GuardianConfig {
            guardian_pk_hashes,
            threshold,
            timelock_seconds,
        };
        write_guardians(&env, sub_id, &cfg);
        // Audit v2.1 Fix A: Updating guardian set invalidates any stale pending recovery request.
        remove_recovery(&env, sub_id);

        sub.nonce = sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        GuardiansConfigured {
            sub_id,
            guardian_count: g_len,
            threshold,
            timelock_seconds,
            nonce,
        }
        .publish(&env);

        Ok(cfg)
    }

    /// Initiates timelocked Post-Quantum key recovery by verifying `M` distinct ML-DSA-65
    /// guardian signatures AND Proof-of-Possession on `new_pq_pk` natively inside CAP-87 host.
    /// Increments monotonic `RecoveryNonce(sub_id)` to defeat replay / timelock-reset DoS attacks!
    pub fn initiate_recovery_pq(
        env: Env,
        sub_id: u64,
        new_pq_pk: BytesN<1952>,
        new_pq_pop_sig: BytesN<3309>,
        approvals: Vec<GuardianApproval>,
        deadline: u64,
    ) -> Result<RecoveryRequest, VaultError> {
        bump_instance(&env);
        let now = env.ledger().timestamp();
        if now > deadline {
            return Err(VaultError::SignatureExpired);
        }
        let sub = read_sub_account(&env, sub_id)?;
        if new_pq_pk == sub.pq_pk {
            return Err(VaultError::IdenticalKeyRotation);
        }
        let cfg = read_guardians(&env, sub_id).ok_or(VaultError::GuardianNotFound)?;
        let app_len = approvals.len();
        if app_len < cfg.threshold || app_len > MAX_GUARDIANS {
            return Err(VaultError::InvalidGuardianConfig);
        }

        // Audit v2.2 Fix (QM-CRIT-1): Bind monotonic `recovery_nonce` and increment it upon
        // initiation so replaying an observed recovery TX can NEVER reset `executable_at`!
        let rec_nonce = read_recovery_nonce(&env, sub_id);
        let payload = build_initiate_recovery_payload(
            &env,
            sub_id,
            &new_pq_pk,
            sub.nonce,
            rec_nonce,
            deadline,
        );
        let mut seen: Vec<BytesN<32>> = Vec::new(&env);

        for approval in approvals.iter() {
            let pk_hash: BytesN<32> = env.crypto().sha256(&approval.guardian_pk.clone().into()).into();
            // Ensure guardian is registered
            let mut registered = false;
            for gh in cfg.guardian_pk_hashes.iter() {
                if gh == pk_hash {
                    registered = true;
                    break;
                }
            }
            if !registered {
                return Err(VaultError::GuardianNotFound);
            }
            // Ensure distinct guardians
            for s in seen.iter() {
                if s == pk_hash {
                    return Err(VaultError::DuplicateGuardianApproval);
                }
            }
            seen.push_back(pk_hash);

            verify_ml_dsa_65(&env, &approval.guardian_pk, &payload, &approval.signature);
            increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;
        }

        // Audit v2.2 Fix (QM-CRIT-3): Verify Proof-of-Possession on replacement `new_pq_pk`.
        let pop_msg = build_key_pop_payload(&env, b"QMUX:V2:POP_SUB:", sub_id, &new_pq_pk);
        verify_ml_dsa_65(&env, &new_pq_pk, &pop_msg, &new_pq_pop_sig);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        let next_rec_nonce = rec_nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_recovery_nonce(&env, sub_id, next_rec_nonce);

        let executable_at = now
            .checked_add(cfg.timelock_seconds)
            .ok_or(VaultError::ArithmeticOverflow)?;
        let req = RecoveryRequest {
            new_pq_pk,
            initiated_at: now,
            executable_at,
            approvals_count: app_len,
        };
        write_recovery(&env, sub_id, &req);

        RecoveryInitiated {
            sub_id,
            executable_at,
            approvals_count: app_len,
        }
        .publish(&env);

        Ok(req)
    }

    /// Allows the legitimate Master ML-DSA-65 key owner to cancel an active recovery request
    /// before the timelock elapses (protects against colluding guardians).
    pub fn cancel_recovery_pq(
        env: Env,
        sub_id: u64,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<(), VaultError> {
        bump_instance(&env);
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        let mut sub = read_sub_account(&env, sub_id)?;
        if nonce != sub.nonce {
            return Err(VaultError::InvalidNonce);
        }
        if read_recovery(&env, sub_id).is_none() {
            return Err(VaultError::RecoveryNotActive);
        }

        let payload = build_cancel_recovery_payload(&env, sub_id, nonce, deadline);
        verify_ml_dsa_65(&env, &sub.pq_pk, &payload, &pq_sig);

        remove_recovery(&env, sub_id);
        sub.nonce = sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        RecoveryCancelled { sub_id, nonce }.publish(&env);
        Ok(())
    }

    /// Finalizes timelocked Post-Quantum recovery once `now >= executable_at`, rotating the
    /// sub-account's Master ML-DSA-65 key, unfreezing it, and revoking any active Ed25519 session.
    pub fn execute_recovery_pq(env: Env, sub_id: u64) -> Result<(), VaultError> {
        bump_instance(&env);
        let req = read_recovery(&env, sub_id).ok_or(VaultError::RecoveryNotActive)?;
        if env.ledger().timestamp() < req.executable_at {
            return Err(VaultError::RecoveryTimelockNotElapsed);
        }
        let mut sub = read_sub_account(&env, sub_id)?;
        sub.pq_pk = req.new_pq_pk;
        sub.frozen = false;
        sub.nonce = sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        remove_recovery(&env, sub_id);

        // Revoke any old Ed25519 session key automatically on key recovery
        if let Some(mut sess) = read_session(&env, sub_id) {
            sess.revoked = true;
            write_session(&env, sub_id, &sess);
        }

        RecoveryExecuted { sub_id }.publish(&env);
        Ok(())
    }

    // ---- Read-Only Audit, State & Exact Canonical Payload Previews ----

    pub fn audit_solvency(env: Env, token: Address) -> SolvencyReport {
        let tc = token::Client::new(&env, &token);
        let live_balance = tc.balance(&env.current_contract_address());
        let total_accounted = read_total_accounted(&env, &token);
        let unattributed = if live_balance >= total_accounted {
            live_balance - total_accounted
        } else {
            0
        };
        SolvencyReport {
            token,
            live_balance,
            total_accounted,
            unattributed_direct_deposits: unattributed,
            is_solvent: live_balance >= total_accounted,
            ledger_sequence: env.ledger().sequence(),
            ledger_timestamp: env.ledger().timestamp(),
        }
    }

    pub fn get_sub_account(env: Env, sub_id: u64) -> Result<SubAccount, VaultError> {
        read_sub_account(&env, sub_id)
    }

    pub fn get_sub_balance(env: Env, sub_id: u64, token: Address) -> i128 {
        read_sub_balance(&env, sub_id, &token)
    }

    pub fn get_token_policy(env: Env, sub_id: u64, token: Address) -> TokenPolicy {
        read_token_policy(&env, sub_id, &token)
    }

    pub fn get_session(env: Env, sub_id: u64) -> Option<SessionKey> {
        read_session(&env, sub_id)
    }

    pub fn get_guardians(env: Env, sub_id: u64) -> Option<GuardianConfig> {
        read_guardians(&env, sub_id)
    }

    pub fn get_recovery(env: Env, sub_id: u64) -> Option<RecoveryRequest> {
        read_recovery(&env, sub_id)
    }

    pub fn get_recovery_nonce(env: Env, sub_id: u64) -> u64 {
        read_recovery_nonce(&env, sub_id)
    }

    pub fn preview_admin_pop_msg(env: Env, new_admin_pq_pk: BytesN<1952>) -> Bytes {
        build_key_pop_payload(&env, b"QMUX:V2:POP_ADMIN:", 0, &new_admin_pq_pk)
    }

    pub fn preview_sub_pop_msg(env: Env, sub_id: u64, new_pq_pk: BytesN<1952>) -> Bytes {
        build_key_pop_payload(&env, b"QMUX:V2:POP_SUB:", sub_id, &new_pq_pk)
    }

    pub fn get_vault_stats(env: Env) -> VaultStats {
        VaultStats {
            sub_account_count: env
                .storage()
                .instance()
                .get(&DataKey::SubAccountCount)
                .unwrap_or(0),
            admin_nonce: env
                .storage()
                .instance()
                .get(&DataKey::AdminNonce)
                .unwrap_or(0),
            total_pq_verifications: env
                .storage()
                .instance()
                .get(&DataKey::TotalPqVerifications)
                .unwrap_or(0),
            total_muxed_deposits: env
                .storage()
                .instance()
                .get(&DataKey::TotalMuxedDeposits)
                .unwrap_or(0),
            total_internal_clearings: env
                .storage()
                .instance()
                .get(&DataKey::TotalInternalClearings)
                .unwrap_or(0),
            total_session_spends: env
                .storage()
                .instance()
                .get(&DataKey::TotalSessionSpends)
                .unwrap_or(0),
        }
    }

    pub fn preview_register_self_msg(
        env: Env,
        sub_id: u64,
        label: String,
        pq_pk: BytesN<1952>,
    ) -> Bytes {
        build_register_self_payload(&env, sub_id, &label, &pq_pk)
    }

    pub fn preview_register_managed_msg(
        env: Env,
        sub_id: u64,
        label: String,
        pq_pk: BytesN<1952>,
        admin_nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_register_managed_admin_payload(&env, sub_id, &label, &pq_pk, admin_nonce, deadline)
    }

    pub fn preview_rotate_admin_msg(
        env: Env,
        new_admin_pq_pk: BytesN<1952>,
        admin_nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_rotate_admin_payload(&env, &new_admin_pq_pk, admin_nonce, deadline)
    }

    pub fn preview_withdraw_message(
        env: Env,
        sub_id: u64,
        token: Address,
        to: MuxedAddress,
        amount: i128,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_withdraw_payload(&env, sub_id, &token, &to, amount, nonce, deadline)
    }

    pub fn preview_internal_msg(
        env: Env,
        from_sub_id: u64,
        to_sub_id: u64,
        token: Address,
        amount: i128,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_internal_transfer_payload(&env, from_sub_id, to_sub_id, &token, amount, nonce, deadline)
    }

    pub fn preview_rotate_key_message(
        env: Env,
        sub_id: u64,
        new_pq_pk: BytesN<1952>,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_rotate_key_payload(&env, sub_id, &new_pq_pk, nonce, deadline)
    }

    pub fn preview_lockdown_message(
        env: Env,
        sub_id: u64,
        frozen: bool,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_lockdown_payload(&env, sub_id, frozen, nonce, deadline)
    }

    pub fn preview_token_policy_msg(
        env: Env,
        sub_id: u64,
        token: Address,
        per_tx_limit: i128,
        daily_limit: i128,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_token_policy_payload(
            &env,
            sub_id,
            &token,
            per_tx_limit,
            daily_limit,
            nonce,
            deadline,
        )
    }

    pub fn preview_credit_direct_message(
        env: Env,
        sub_id: u64,
        token: Address,
        amount: i128,
        ledger_ref: BytesN<32>,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_credit_direct_payload(&env, sub_id, &token, amount, &ledger_ref, nonce, deadline)
    }

    pub fn preview_auth_session_msg(
        env: Env,
        sub_id: u64,
        ed25519_pk: BytesN<32>,
        token: Address,
        max_per_tx: i128,
        max_total: i128,
        expires_at: u64,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_auth_session_payload(
            &env,
            sub_id,
            &ed25519_pk,
            &token,
            max_per_tx,
            max_total,
            expires_at,
            nonce,
            deadline,
        )
    }

    pub fn preview_revoke_session_msg(
        env: Env,
        sub_id: u64,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_revoke_session_payload(&env, sub_id, nonce, deadline)
    }

    pub fn preview_session_spend_msg(
        env: Env,
        sub_id: u64,
        token: Address,
        to: MuxedAddress,
        amount: i128,
        session_epoch: u64,
        session_nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_session_spend_payload(
            &env,
            sub_id,
            &token,
            &to,
            amount,
            session_epoch,
            session_nonce,
            deadline,
        )
    }

    pub fn preview_batch_internal_msg(
        env: Env,
        from_sub_id: u64,
        token: Address,
        legs: Vec<BatchTransferLeg>,
        nonce: u64,
        deadline: u64,
    ) -> Result<Bytes, VaultError> {
        build_batch_internal_payload(&env, from_sub_id, &token, &legs, nonce, deadline)
    }

    pub fn preview_set_guardians_msg(
        env: Env,
        sub_id: u64,
        guardian_pk_hashes: Vec<BytesN<32>>,
        threshold: u32,
        timelock_seconds: u64,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_set_guardians_payload(
            &env,
            sub_id,
            &guardian_pk_hashes,
            threshold,
            timelock_seconds,
            nonce,
            deadline,
        )
    }

    pub fn preview_init_recovery_msg(
        env: Env,
        sub_id: u64,
        new_pq_pk: BytesN<1952>,
        sub_nonce: u64,
        recovery_nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_initiate_recovery_payload(
            &env,
            sub_id,
            &new_pq_pk,
            sub_nonce,
            recovery_nonce,
            deadline,
        )
    }

    pub fn preview_cancel_recovery_msg(
        env: Env,
        sub_id: u64,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_cancel_recovery_payload(&env, sub_id, nonce, deadline)
    }

    // -------------------------------------------------------------------------
    // v3.0 — Zero-Oracle NUMS Proof-of-Shor Global Circuit Breaker
    // -------------------------------------------------------------------------

    #[cfg(test)]
    pub fn set_test_canary_pk(env: Env, canary_pk: BytesN<32>) {
        env.storage()
            .instance()
            .set(&soroban_sdk::symbol_short!("TCAN"), &canary_pk);
    }

    #[cfg(test)]
    pub fn set_test_p256_canary_pk(env: Env, canary_pk: BytesN<65>) {
        env.storage()
            .instance()
            .set(&soroban_sdk::symbol_short!("TP256"), &canary_pk);
    }

    /// Funds the on-chain Proof-of-Shor white-hat bounty pool (exact solvency preserved).
    pub fn fund_qday_bounty(
        env: Env,
        from: Address,
        token: Address,
        amount: i128,
    ) -> Result<i128, VaultError> {
        bump_instance(&env);
        if amount <= 0 {
            return Err(VaultError::InvalidAmount);
        }
        from.require_auth();
        let vault_addr = env.current_contract_address();
        let tc = token::Client::new(&env, &token);
        let bal_before = tc.balance(&vault_addr);
        tc.transfer(&from, &vault_addr, &amount);
        let bal_after = tc.balance(&vault_addr);
        let delta = bal_after
            .checked_sub(bal_before)
            .ok_or(VaultError::ArithmeticOverflow)?;
        if delta != amount {
            return Err(VaultError::CustodyDeltaMismatch);
        }

        let new_bounty = read_qday_bounty(&env, &token)
            .checked_add(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;
        let new_total = read_total_accounted(&env, &token)
            .checked_add(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_qday_bounty(&env, &token, new_bounty);
        write_total_accounted(&env, &token, new_total);

        QDayBountyFunded {
            token,
            from,
            amount,
            new_bounty,
        }
        .publish(&env);
        Ok(new_bounty)
    }

    /// Permissionless Zero-Oracle Proof-of-Shor Circuit Breaker:
    /// Submitting a valid Ed25519 signature for the provably unowned NUMS Curve25519 canary
    /// mathematically proves Ed25519 has fallen — atomically killing ALL Ed25519 hot sessions
    /// globally across all 2^64 sub-accounts and paying the white-hat bounty to `bounty_recipient`.
    pub fn prove_ed25519_broken(
        env: Env,
        token: Address,
        bounty_recipient: Address,
        ed_sig: BytesN<64>,
    ) -> Result<i128, VaultError> {
        bump_instance(&env);
        if is_global_qday_active(&env) {
            return Err(VaultError::QDayAlreadyTriggered);
        }
        let vault_addr = env.current_contract_address();
        if bounty_recipient == vault_addr {
            return Err(VaultError::SelfTransferNotAllowed);
        }
        let canary_pk = read_canary_pk(&env);
        let payload = build_qday_proof_payload(&env, &bounty_recipient);
        // Native Stellar Protocol 30 Ed25519 verification — panics on any forged signature.
        env.crypto().ed25519_verify(&canary_pk, &payload, &ed_sig);

        let ledger_seq = env.ledger().sequence();
        env.storage().instance().set(&DataKey::GlobalQDayMode, &true);
        env.storage()
            .instance()
            .set(&DataKey::QDayTriggeredLedger, &ledger_seq);

        let bounty = read_qday_bounty(&env, &token);
        if bounty > 0 {
            let new_total = read_total_accounted(&env, &token)
                .checked_sub(bounty)
                .ok_or(VaultError::ArithmeticOverflow)?;
            write_qday_bounty(&env, &token, 0);
            write_total_accounted(&env, &token, new_total);

            let tc = token::Client::new(&env, &token);
            let bal_before = tc.balance(&vault_addr);
            tc.transfer(&vault_addr, &bounty_recipient, &bounty);
            let bal_after = tc.balance(&vault_addr);
            let delta = bal_before
                .checked_sub(bal_after)
                .ok_or(VaultError::ArithmeticOverflow)?;
            if delta != bounty || bal_after < new_total {
                return Err(VaultError::CustodyDeltaMismatch);
            }
        }

        GlobalQDayTriggered {
            token,
            bounty_recipient,
            bounty_paid: bounty,
            ledger_sequence: ledger_seq,
        }
        .publish(&env);
        Ok(bounty)
    }

    /// v4.0 Permissionless Dual-Curve Proof-of-Shor Circuit Breaker (NIST P-256 / secp256r1):
    /// Submitting a valid CAP-51 ECDSA-P256 signature for the provably unowned NUMS P-256 canary
    /// mathematically proves NIST P-256 (WebAuthn / Passkeys / Apple Enclave) has fallen —
    /// atomically killing Passkey fast-paths across linked `PqAccount` smart accounts and paying
    /// the remaining Shor white-hat bounty to `bounty_recipient`.
    pub fn prove_secp256r1_broken(
        env: Env,
        token: Address,
        bounty_recipient: Address,
        p256_sig: BytesN<64>,
    ) -> Result<i128, VaultError> {
        bump_instance(&env);
        if is_p256_qday_mode_active(&env) {
            return Err(VaultError::QDayAlreadyTriggered);
        }
        let vault_addr = env.current_contract_address();
        if bounty_recipient == vault_addr {
            return Err(VaultError::SelfTransferNotAllowed);
        }
        let canary_pk = read_p256_canary_pk(&env);
        let payload = build_p256_qday_proof_payload(&env, &bounty_recipient);
        let msg_hash = env.crypto().sha256(&payload);
        // Native Stellar CAP-51 secp256r1 verification — panics on any forged signature.
        env.crypto().secp256r1_verify(&canary_pk, &msg_hash, &p256_sig);

        let ledger_seq = env.ledger().sequence();
        env.storage().instance().set(&DataKey::P256QDayMode, &true);
        env.storage()
            .instance()
            .set(&DataKey::P256QDayTriggeredLedger, &ledger_seq);

        let bounty = read_qday_bounty(&env, &token);
        if bounty > 0 {
            let new_total = read_total_accounted(&env, &token)
                .checked_sub(bounty)
                .ok_or(VaultError::ArithmeticOverflow)?;
            write_qday_bounty(&env, &token, 0);
            write_total_accounted(&env, &token, new_total);

            let tc = token::Client::new(&env, &token);
            let bal_before = tc.balance(&vault_addr);
            tc.transfer(&vault_addr, &bounty_recipient, &bounty);
            let bal_after = tc.balance(&vault_addr);
            let delta = bal_before
                .checked_sub(bal_after)
                .ok_or(VaultError::ArithmeticOverflow)?;
            if delta != bounty || bal_after < new_total {
                return Err(VaultError::CustodyDeltaMismatch);
            }
        }

        GlobalQDayTriggered {
            token,
            bounty_recipient,
            bounty_paid: bounty,
            ledger_sequence: ledger_seq,
        }
        .publish(&env);
        Ok(bounty)
    }

    pub fn get_qday_status(env: Env, token: Address) -> QDayStatus {
        let ed_broken = is_global_qday_active(&env);
        let p256_broken = is_p256_qday_mode_active(&env);
        QDayStatus {
            canary_pk: read_canary_pk(&env),
            qday_active: ed_broken,
            triggered_ledger: env
                .storage()
                .instance()
                .get(&DataKey::QDayTriggeredLedger)
                .unwrap_or(0),
            p256_canary_pk: read_p256_canary_pk(&env),
            p256_qday_active: p256_broken,
            p256_triggered_ledger: env
                .storage()
                .instance()
                .get(&DataKey::P256QDayTriggeredLedger)
                .unwrap_or(0),
            any_curve_broken: ed_broken || p256_broken,
            bounty_balance: read_qday_bounty(&env, &token),
        }
    }

    /// Lightweight zero-arg read-only Dual-Curve Q-Day Canary oracle for `PqAccount::__check_auth`:
    /// returns true if EITHER Curve25519 (Ed25519) OR NIST P-256 (secp256r1) has been broken!
    pub fn is_qday_active(env: Env) -> bool {
        is_global_qday_active(&env) || is_p256_qday_mode_active(&env)
    }

    /// Curve-specific Q-Day oracle: returns true strictly when Ed25519 (Curve25519) is broken.
    pub fn is_ed25519_qday_active(env: Env) -> bool {
        is_global_qday_active(&env)
    }

    /// Curve-specific Q-Day oracle: returns true strictly when NIST P-256 (secp256r1) is broken.
    pub fn is_p256_qday_active(env: Env) -> bool {
        is_p256_qday_mode_active(&env)
    }

    pub fn preview_qday_proof_msg(env: Env, bounty_recipient: Address) -> Bytes {
        build_qday_proof_payload(&env, &bounty_recipient)
    }

    pub fn preview_p256_qday_proof_hash(env: Env, bounty_recipient: Address) -> BytesN<32> {
        let payload = build_p256_qday_proof_payload(&env, &bounty_recipient);
        env.crypto().sha256(&payload).into()
    }

    // -------------------------------------------------------------------------
    // v3.0 — Active Breach Honeypot Tripwire (Published-Key Trap — Works Today)
    // -------------------------------------------------------------------------

    /// Arms (or re-arms) a decoy Ed25519 tripwire key for `sub_id` authorized by Master ML-DSA-65.
    pub fn arm_honeypot_pq(
        env: Env,
        sub_id: u64,
        decoy_pk: BytesN<32>,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<HoneypotConfig, VaultError> {
        bump_instance(&env);
        if env.ledger().timestamp() > deadline {
            return Err(VaultError::SignatureExpired);
        }
        let mut sub = read_sub_account(&env, sub_id)?;
        if nonce != sub.nonce {
            return Err(VaultError::InvalidNonce);
        }
        let payload = build_arm_honeypot_payload(&env, sub_id, &decoy_pk, nonce, deadline);
        verify_ml_dsa_65(&env, &sub.pq_pk, &payload, &pq_sig);

        let prev_trips = read_honeypot(&env, sub_id).map(|h| h.trip_count).unwrap_or(0);
        let hp = HoneypotConfig {
            decoy_pk: decoy_pk.clone(),
            tripped: false,
            trip_count: prev_trips,
            last_tripped_ledger: 0,
            last_attacker_tag: String::from_str(&env, ""),
        };
        write_honeypot(&env, sub_id, &hp);

        sub.nonce = sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        HoneypotArmed {
            sub_id,
            decoy_pk,
            nonce,
        }
        .publish(&env);
        Ok(hp)
    }

    /// Permissionless Active Breach Trap: anyone who steals/uses the planted decoy Ed25519 key
    /// triggers this trap — verifying the real decoy signature on-chain, immediately revoking
    /// any live Ed25519 hot session on `sub_id`, and locking funds safely behind Master ML-DSA-65.
    pub fn trigger_honeypot_trap(
        env: Env,
        sub_id: u64,
        attacker_tag: String,
        decoy_sig: BytesN<64>,
    ) -> Result<HoneypotConfig, VaultError> {
        bump_instance(&env);
        let _ = read_sub_account(&env, sub_id)?;
        let mut hp = read_honeypot(&env, sub_id).ok_or(VaultError::HoneypotNotArmed)?;

        let payload = build_honeypot_trap_payload(&env, sub_id, &attacker_tag);
        env.crypto().ed25519_verify(&hp.decoy_pk, &payload, &decoy_sig);

        let mut session_killed = false;
        if let Some(mut session) = read_session(&env, sub_id) {
            if !session.revoked {
                session.revoked = true;
                write_session(&env, sub_id, &session);
                session_killed = true;
            }
        }

        let ledger_seq = env.ledger().sequence();
        hp.tripped = true;
        hp.trip_count = hp
            .trip_count
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        hp.last_tripped_ledger = ledger_seq;
        hp.last_attacker_tag = attacker_tag.clone();
        write_honeypot(&env, sub_id, &hp);

        HoneypotBreachTrapped {
            sub_id,
            attacker_tag,
            session_killed,
            trip_count: hp.trip_count,
            ledger_sequence: ledger_seq,
        }
        .publish(&env);
        Ok(hp)
    }

    pub fn get_honeypot(env: Env, sub_id: u64) -> Option<HoneypotConfig> {
        read_honeypot(&env, sub_id)
    }

    pub fn preview_arm_honeypot_msg(
        env: Env,
        sub_id: u64,
        decoy_pk: BytesN<32>,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_arm_honeypot_payload(&env, sub_id, &decoy_pk, nonce, deadline)
    }

    pub fn preview_honeypot_trap_msg(env: Env, sub_id: u64, attacker_tag: String) -> Bytes {
        build_honeypot_trap_payload(&env, sub_id, &attacker_tag)
    }

    // -------------------------------------------------------------------------
    // v3.0 — 1,024x+ Grover-Safe Post-Quantum Merkle Clearing
    // -------------------------------------------------------------------------

    /// Commits a SHA-256 Merkle Root authorizing up to 2^20 (1,048,576) payouts under ONE
    /// single 3,309-byte ML-DSA-65 signature (3.23 B/recipient for 1,024 payouts).
    pub fn commit_pq_merkle_batch(
        env: Env,
        from_sub_id: u64,
        token: Address,
        merkle_root: BytesN<32>,
        total_amount: i128,
        leaf_count: u32,
        expires_at: u64,
        nonce: u64,
        deadline: u64,
        pq_sig: BytesN<3309>,
    ) -> Result<u64, VaultError> {
        bump_instance(&env);
        let now = env.ledger().timestamp();
        if now > deadline {
            return Err(VaultError::SignatureExpired);
        }
        if total_amount <= 0
            || leaf_count == 0
            || leaf_count > (1u32 << MAX_MERKLE_DEPTH)
            || expires_at <= now
        {
            return Err(VaultError::InvalidMerkleConfig);
        }

        let mut sub = read_sub_account(&env, from_sub_id)?;
        if sub.frozen {
            return Err(VaultError::SubAccountFrozen);
        }
        if nonce != sub.nonce {
            return Err(VaultError::InvalidNonce);
        }

        let payload = build_merkle_batch_payload(
            &env,
            from_sub_id,
            &token,
            &merkle_root,
            total_amount,
            leaf_count,
            expires_at,
            nonce,
            deadline,
        );
        verify_ml_dsa_65(&env, &sub.pq_pk, &payload, &pq_sig);

        let from_bal = read_sub_balance(&env, from_sub_id, &token);
        if total_amount > from_bal {
            return Err(VaultError::InsufficientBalance);
        }
        check_and_record_token_spend(&env, from_sub_id, &token, total_amount)?;

        let new_from_bal = from_bal
            .checked_sub(total_amount)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_balance(&env, from_sub_id, &token, new_from_bal);

        let batch_id = env
            .storage()
            .instance()
            .get::<_, u64>(&DataKey::MerkleBatchCount)
            .unwrap_or(0)
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        env.storage()
            .instance()
            .set(&DataKey::MerkleBatchCount, &batch_id);

        let batch = MerkleBatch {
            batch_id,
            from_sub_id,
            token: token.clone(),
            merkle_root: merkle_root.clone(),
            total_amount,
            remaining_amount: total_amount,
            leaf_count,
            claimed_count: 0,
            expires_at,
            reclaimed: false,
        };
        write_merkle_batch(&env, &batch);

        sub.nonce = sub
            .nonce
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_sub_account(&env, &sub);
        increment_instance_counter(&env, &DataKey::TotalPqVerifications)?;

        MerkleBatchCommitted {
            batch_id,
            from_sub_id,
            token,
            merkle_root,
            total_amount,
            leaf_count,
            expires_at,
        }
        .publish(&env);
        Ok(batch_id)
    }

    /// Permissionless Grover-Safe Hash-Only Claim: settles any recipient leaf using a domain-separated
    /// SHA-256 Merkle proof (128-bit quantum security, zero additional ML-DSA-65 signatures needed)
    /// protected by a bit-packed u128 claimed bitmap and exact outbound custody-delta solvency check.
    pub fn claim_pq_merkle_leaf(
        env: Env,
        batch_id: u64,
        leaf_index: u32,
        recipient: MuxedAddress,
        amount: i128,
        proof: Vec<BytesN<32>>,
    ) -> Result<i128, VaultError> {
        bump_instance(&env);
        if amount <= 0 {
            return Err(VaultError::InvalidAmount);
        }
        let vault_addr = env.current_contract_address();
        if recipient.address() == vault_addr {
            return Err(VaultError::SelfTransferNotAllowed);
        }
        let mut batch = read_merkle_batch(&env, batch_id)?;
        if batch.reclaimed || env.ledger().timestamp() > batch.expires_at {
            return Err(VaultError::MerkleBatchExpired);
        }
        if leaf_index >= batch.leaf_count || proof.len() > MAX_MERKLE_DEPTH {
            return Err(VaultError::InvalidMerkleProof);
        }
        if is_leaf_claimed(&env, batch_id, leaf_index) {
            return Err(VaultError::MerkleLeafAlreadyClaimed);
        }
        if amount > batch.remaining_amount {
            return Err(VaultError::InsufficientBalance);
        }

        let leaf_hash = compute_merkle_leaf_hash(&env, batch_id, leaf_index, &recipient, amount);
        if !verify_merkle_proof(&env, &leaf_hash, leaf_index, &proof, &batch.merkle_root) {
            return Err(VaultError::InvalidMerkleProof);
        }

        let new_remaining = batch
            .remaining_amount
            .checked_sub(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;
        let new_total = read_total_accounted(&env, &batch.token)
            .checked_sub(amount)
            .ok_or(VaultError::ArithmeticOverflow)?;

        mark_leaf_claimed(&env, batch_id, leaf_index);
        batch.remaining_amount = new_remaining;
        batch.claimed_count = batch
            .claimed_count
            .checked_add(1)
            .ok_or(VaultError::ArithmeticOverflow)?;
        write_merkle_batch(&env, &batch);
        write_total_accounted(&env, &batch.token, new_total);

        let tc = token::Client::new(&env, &batch.token);
        let bal_before = tc.balance(&vault_addr);
        tc.transfer(&vault_addr, &recipient, &amount);
        let bal_after = tc.balance(&vault_addr);
        let delta = bal_before
            .checked_sub(bal_after)
            .ok_or(VaultError::ArithmeticOverflow)?;
        if delta != amount || bal_after < new_total {
            return Err(VaultError::CustodyDeltaMismatch);
        }

        MerkleLeafClaimed {
            batch_id,
            leaf_index,
            recipient: recipient.address(),
            amount,
            remaining_amount: new_remaining,
        }
        .publish(&env);
        Ok(new_remaining)
    }

    /// Permissionlessly returns unclaimed escrow to `batch.from_sub_id` after `expires_at`.
    pub fn reclaim_expired_merkle_batch(env: Env, batch_id: u64) -> Result<i128, VaultError> {
        bump_instance(&env);
        let mut batch = read_merkle_batch(&env, batch_id)?;
        if batch.reclaimed {
            return Err(VaultError::MerkleBatchExpired);
        }
        if env.ledger().timestamp() <= batch.expires_at {
            return Err(VaultError::MerkleBatchNotExpired);
        }

        let reclaim_amt = batch.remaining_amount;
        batch.remaining_amount = 0;
        batch.reclaimed = true;
        write_merkle_batch(&env, &batch);

        if reclaim_amt > 0 {
            let prev = read_sub_balance(&env, batch.from_sub_id, &batch.token);
            let next = prev
                .checked_add(reclaim_amt)
                .ok_or(VaultError::ArithmeticOverflow)?;
            write_sub_balance(&env, batch.from_sub_id, &batch.token, next);
        }

        MerkleBatchReclaimed {
            batch_id,
            from_sub_id: batch.from_sub_id,
            reclaimed_amount: reclaim_amt,
        }
        .publish(&env);
        Ok(reclaim_amt)
    }

    pub fn get_merkle_batch(env: Env, batch_id: u64) -> Result<MerkleBatch, VaultError> {
        read_merkle_batch(&env, batch_id)
    }

    pub fn is_merkle_leaf_claimed(env: Env, batch_id: u64, leaf_index: u32) -> bool {
        is_leaf_claimed(&env, batch_id, leaf_index)
    }

    pub fn preview_merkle_batch_msg(
        env: Env,
        from_sub_id: u64,
        token: Address,
        merkle_root: BytesN<32>,
        total_amount: i128,
        leaf_count: u32,
        expires_at: u64,
        nonce: u64,
        deadline: u64,
    ) -> Bytes {
        build_merkle_batch_payload(
            &env,
            from_sub_id,
            &token,
            &merkle_root,
            total_amount,
            leaf_count,
            expires_at,
            nonce,
            deadline,
        )
    }

    pub fn preview_merkle_leaf_hash(
        env: Env,
        batch_id: u64,
        leaf_index: u32,
        recipient: MuxedAddress,
        amount: i128,
    ) -> BytesN<32> {
        compute_merkle_leaf_hash(&env, batch_id, leaf_index, &recipient, amount)
    }
}

#[cfg(test)]
mod test;
