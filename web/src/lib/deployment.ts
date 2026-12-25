export interface LiveTxRecord {
  label: string;
  method: string;
  hash: string;
  ledger: number;
  minResourceFeeStroops: string;
  txByteSize: number;
  explorerUrl: string;
}

export interface BreachProof {
  label: string;
  method: string;
  blocked: boolean;
  rpcError: string;
}

export interface SubAccountSeed {
  subId: string;
  label: string;
  type: "managed" | "self-derived-bit63";
  wAddress: string;
  xlmBalanceStroops: string;
  pqPkPrefixHex: string;
}

export const DEPLOYMENT = {
  "version": "4.0.0",
  "network": "Stellar Testnet (Protocol 30)",
  "rpcUrl": "https://soroban-testnet.stellar.org",
  "networkPassphrase": "Test SDF Network ; September 2015",
  "deployedAt": "2026-12-25T13:12:45.808Z",
  "deployerAddress": "GCWYWCVPJDHPZBUFR7PISNNV7J2AFLXABFPNWUUJRZD7SYDXT3SHTQT5",
  "xlmSacAddress": "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  "contracts": {
    "quantumMux": {
      "contractId": "CCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVJHRJ",
      "explorerUrl": "https://stellar.expert/explorer/testnet/contract/CCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVJHRJ",
      "wasmSizeBytes": 77993,
      "exportedFunctions": 68
    },
    "pqAccount": {
      "contractId": "CCDE423F3WUQYKETYMQY72XM6PJRJMQE244C75STOHWNVJNWWKJ2ORMY",
      "explorerUrl": "https://stellar.expert/explorer/testnet/contract/CCDE423F3WUQYKETYMQY72XM6PJRJMQE244C75STOHWNVJNWWKJ2ORMY",
      "wasmSizeBytes": 21812,
      "exportedFunctions": 8,
      "liveCheckAuthTxHash": "419b5cca67d0a6864aef0d1c54935aa1a91f9e9375de3e04e723c471daea0a39",
      "liveCheckAuthExplorerUrl": "https://stellar.expert/explorer/testnet/tx/419b5cca67d0a6864aef0d1c54935aa1a91f9e9375de3e04e723c471daea0a39",
      "state": {
        "mode": "PasskeyWithPqQDayAutoUpgrade",
        "allowContractDeploy": false,
        "frozen": false,
        "pqPkPrefixHex": "v4-ml-dsa-65-live",
        "ed25519PkHex": "passkey-secp256r1-dual-curve-qday-lockdown"
      }
    }
  },
  "numsCanary": {
    "seed": "QuantumMux:NUMS:ProofOfShorCanary:StellarProtocol30:v1",
    "counter": 3,
    "pkHex": "7a79bb56de54baf4ccae3e341cb6b65bb440722d7f2359592d82bc42ad8d6a75",
    "stellarAddress": "GB5HTO2W3ZKLV5GMVY7DIHFWWZN3IQDSFV7SGWKZFWBLYQVNRVVHKLHR",
    "p256Seed": "QuantumMux:NUMS:secp256r1:ShorCanary:v4:1",
    "p256PkHex": "046154837901529189f414371d0d7935e09c53b8d3566928a1f9dde9d5ac9d9e6f694c273d99afd870e616ead06dc4230ca1556e10e3e3588a3e3132fbe37f79d4",
    "bountyStroops": "100000000"
  },
  "liveHoneypot": {
    "subId": "9999",
    "muxedWAddress": "WCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVIAAAAAAAAABHB5NHO",
    "balanceStroops": "250000000",
    "publicDecoySecretKey": "SBYMYB6ZNG6JXH6PCPYHE7TY5V7YI6OMOWZSHRILMJDCGOAU56N23ZYN",
    "publicDecoyPublicKey": "GBHFTV27PFVQLKTEFCY5XHNCKVS6U3RCTTYS5Z3ROVR7GLAX23BJAX72",
    "tripCount": 1
  },
  "merklePayroll1024": {
    "batchId": 1,
    "fromSubId": "1001",
    "seed": "QMUX:V3:PAYROLL_1024:STELLAR_PROTOCOL_30",
    "leafCount": 1024,
    "leafAmountStroops": "100000",
    "totalAmountStroops": "102400000",
    "remainingAmountStroops": "102300000",
    "claimedCount": 1,
    "merkleRootHex": "2963cfa4291f9c305f9f3a1c7d196213bd1378d3c82fc003657134927287f975",
    "expiresAt": "1800796120",
    "bytesPerRecipient": 3.23
  },
  "subAccounts": [
    {
      "subId": "1001",
      "label": "Institutional Treasury",
      "type": "managed",
      "wAddress": "WCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVIAAAAAAAAAAD5GICA",
      "xlmBalanceStroops": "627600000",
      "pqPkPrefixHex": "ml-dsa-65-1952b"
    },
    {
      "subId": "1002",
      "label": "Market Making Desk",
      "type": "managed",
      "wAddress": "WCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVIAAAAAAAAAAD5LZRA",
      "xlmBalanceStroops": "400000000",
      "pqPkPrefixHex": "ml-dsa-65-1952b"
    },
    {
      "subId": "9999",
      "label": "Live Published-Key Honeypot",
      "type": "managed",
      "wAddress": "WCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVIAAAAAAAAABHB5NHO",
      "xlmBalanceStroops": "250000000",
      "pqPkPrefixHex": "ml-dsa-65-1952b"
    },
    {
      "subId": "14422710781950413228",
      "label": "Alice Sovereign PQ",
      "type": "self-derived-bit63",
      "wAddress": "WCEXSGBXQE3MMSH3AEPHHODEAU4EH7MRMSXGSQOQ6SPVHVBWT2RVJSBHYMFJQWOJVQVBM",
      "xlmBalanceStroops": "150000000",
      "pqPkPrefixHex": "ml-dsa-65-1952b"
    }
  ],
  "guardians1001": {
    "threshold": 2,
    "totalGuardians": 3,
    "timelockSeconds": 3600,
    "guardianHashPrefixes": [
      "sha256-g1-pq",
      "sha256-g2-pq",
      "sha256-g3-pq"
    ]
  },
  "liveSolvencyAudit": {
    "is_solvent": true,
    "ledger_sequence": 6436138,
    "ledger_timestamp": "1798204468",
    "live_balance": "1629900000",
    "token": "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
    "total_accounted": "1629900000",
    "unattributed_direct_deposits": "0"
  },
  "liveVaultStats": {
    "admin_nonce": "3",
    "sub_account_count": "4",
    "total_internal_clearings": "2",
    "total_muxed_deposits": "3",
    "total_pq_verifications": "15",
    "total_session_spends": "1"
  },
  "transactions": [
    {
      "label": "Register Managed #1001 (Institutional Treasury)",
      "method": "register_managed_sub",
      "hash": "6f107de8b97ad392b35e83dd6f168158e2e7b289c1231e89abf4c5571e92ef21",
      "ledger": 6436096,
      "minResourceFeeStroops": "301312",
      "txByteSize": 12152,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/6f107de8b97ad392b35e83dd6f168158e2e7b289c1231e89abf4c5571e92ef21"
    },
    {
      "label": "Register Managed #1002 (Market Making Desk)",
      "method": "register_managed_sub",
      "hash": "575cca08307c024de912b2b1fac98156c66432e347db2ee8f66d7c18acd6e668",
      "ledger": 6436102,
      "minResourceFeeStroops": "300831",
      "txByteSize": 12144,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/575cca08307c024de912b2b1fac98156c66432e347db2ee8f66d7c18acd6e668"
    },
    {
      "label": "Register Managed #9999 (Live Published-Key Honeypot)",
      "method": "register_managed_sub",
      "hash": "1c265db5bab527d17369390457c48c06d824b6c085fa0e1b0cd63a30b16d06d4",
      "ledger": 6436106,
      "minResourceFeeStroops": "301794",
      "txByteSize": 12156,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/1c265db5bab527d17369390457c48c06d824b6c085fa0e1b0cd63a30b16d06d4"
    },
    {
      "label": "Permissionless Bit-63 Self Registration",
      "method": "register_self_pq",
      "hash": "090c8ed018cca84802d9fd3d9dd3a8c941553998156f9f85410fba85b8b93e92",
      "ledger": 6436108,
      "minResourceFeeStroops": "291881",
      "txByteSize": 7664,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/090c8ed018cca84802d9fd3d9dd3a8c941553998156f9f85410fba85b8b93e92"
    },
    {
      "label": "CAP-84 W... Deposit 150 XLM -> #1001",
      "method": "deposit_muxed",
      "hash": "2d607a38a3b0087475c0aab3547bf266f36b01422e7d930dfd26868093bc8385",
      "ledger": 6436109,
      "minResourceFeeStroops": "165590",
      "txByteSize": 1916,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/2d607a38a3b0087475c0aab3547bf266f36b01422e7d930dfd26868093bc8385"
    },
    {
      "label": "CAP-84 W... Deposit 25 XLM -> #9999 Honeypot",
      "method": "deposit_muxed",
      "hash": "207d91aaf715a00f1a82c498a749bc8bdca551329dda65bfafbf2df63a47f6b4",
      "ledger": 6436110,
      "minResourceFeeStroops": "38364",
      "txByteSize": 1916,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/207d91aaf715a00f1a82c498a749bc8bdca551329dda65bfafbf2df63a47f6b4"
    },
    {
      "label": "Fund Global NUMS Proof-of-Shor Bounty (10 XLM)",
      "method": "fund_qday_bounty",
      "hash": "c4fff0d14281b2c47b3a5437d6a68c097d583e241f90d5ba8a1f677e92b8ec31",
      "ledger": 6436111,
      "minResourceFeeStroops": "33981",
      "txByteSize": 1644,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/c4fff0d14281b2c47b3a5437d6a68c097d583e241f90d5ba8a1f677e92b8ec31"
    },
    {
      "label": "Authorize #9999 Scoped Hot Session",
      "method": "authorize_session_pq",
      "hash": "3f1dbcebb04c0832757b2be45495c156e313b8025c9d410e2ffb395727ca7975",
      "ledger": 6436112,
      "minResourceFeeStroops": "75559",
      "txByteSize": 5356,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/3f1dbcebb04c0832757b2be45495c156e313b8025c9d410e2ffb395727ca7975"
    },
    {
      "label": "Arm #9999 Published-Key Breach Honeypot",
      "method": "arm_honeypot_pq",
      "hash": "2cd77c220cf6aae5fc52f027d351c51d7116a5313194570ada92dbc71aeed560",
      "ledger": 6436113,
      "minResourceFeeStroops": "55983",
      "txByteSize": 5228,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/2cd77c220cf6aae5fc52f027d351c51d7116a5313194570ada92dbc71aeed560"
    },
    {
      "label": "LIVE Published-Key Honeypot Trap (Auto-Kills Hot Session)",
      "method": "trigger_honeypot_trap",
      "hash": "495e997a29f990a758f4835987c54a9239fb2aa88835f73a9668a863c2de7f2a",
      "ledger": 6436114,
      "minResourceFeeStroops": "14547",
      "txByteSize": 976,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/495e997a29f990a758f4835987c54a9239fb2aa88835f73a9668a863c2de7f2a"
    },
    {
      "label": "Commit 1,024-Recipient PQ Merkle Batch (1 Sig = 3.23 B/recipient)",
      "method": "commit_pq_merkle_batch",
      "hash": "266a70ab1abbf660ce9a9df9918757b568ad250cea793f1cf0a92d06af914999",
      "ledger": 6436119,
      "minResourceFeeStroops": "124148",
      "txByteSize": 5692,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/266a70ab1abbf660ce9a9df9918757b568ad250cea793f1cf0a92d06af914999"
    },
    {
      "label": "Claim Leaf #0 of 1,024-Leaf Batch (Hash-Only, 0 ML-DSA Sig)",
      "method": "claim_pq_merkle_leaf",
      "hash": "dd19b2fd39c74eb16c699340426cd7acd82d095d17dfd8b0e11cd132e1a3abbf",
      "ledger": 6436120,
      "minResourceFeeStroops": "142966",
      "txByteSize": 1920,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/dd19b2fd39c74eb16c699340426cd7acd82d095d17dfd8b0e11cd132e1a3abbf"
    },
    {
      "label": "Amortized Batch PQ Clearing (1 Sig -> W... Legs)",
      "method": "batch_transfer_internal_pq",
      "hash": "a3a44a40cc7e7e06d2ca758d3ba8f4ee37f0ac2f9be95a2cfcfa5121c6fb2f86",
      "ledger": 6436122,
      "minResourceFeeStroops": "67097",
      "txByteSize": 6364,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/a3a44a40cc7e7e06d2ca758d3ba8f4ee37f0ac2f9be95a2cfcfa5121c6fb2f86"
    },
    {
      "label": "CAP-87 Native ML-DSA-65 Withdrawal (20 XLM)",
      "method": "withdraw_pq",
      "hash": "b769835bf179272e817c64f62ac418f989a485626d74b17ce3aded473cc390d8",
      "ledger": 6436124,
      "minResourceFeeStroops": "30427",
      "txByteSize": 5964,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/b769835bf179272e817c64f62ac418f989a485626d74b17ce3aded473cc390d8"
    },
    {
      "label": "Configure 2-of-3 PQ Guardians (3600s Timelock)",
      "method": "set_guardians_pq",
      "hash": "9b0f77e08777c025b23c490983ba896e99c221c834a03e3e5a5eb9d43b2556a9",
      "ledger": 6436125,
      "minResourceFeeStroops": "63404",
      "txByteSize": 5496,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/9b0f77e08777c025b23c490983ba896e99c221c834a03e3e5a5eb9d43b2556a9"
    },
    {
      "label": "Authorize Scoped Ed25519 Session (Epoch 1)",
      "method": "authorize_session_pq",
      "hash": "7d2b3d27ca28cec8c5ed3c7fecc2a35340a5caa39943a5ee6f21dc35c0d6dd47",
      "ledger": 6436127,
      "minResourceFeeStroops": "75581",
      "txByteSize": 5356,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/7d2b3d27ca28cec8c5ed3c7fecc2a35340a5caa39943a5ee6f21dc35c0d6dd47"
    },
    {
      "label": "Scoped Ed25519 Session Spend (3 XLM)",
      "method": "spend_session_ed25519",
      "hash": "4c101c078baf3065c51fb81b72fe6bb086e2811d3d12c606492884ef79af7293",
      "ledger": 6436133,
      "minResourceFeeStroops": "24387",
      "txByteSize": 1760,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/4c101c078baf3065c51fb81b72fe6bb086e2811d3d12c606492884ef79af7293"
    },
    {
      "label": "1-TX Master ML-DSA-65 Kill Switch",
      "method": "revoke_session_pq",
      "hash": "3e9d7f582ac8a64a33d505261e6ec36ae0b08fefbb34b3c5c2e0c87bdb9a09a2",
      "ledger": 6436134,
      "minResourceFeeStroops": "21829",
      "txByteSize": 5180,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/3e9d7f582ac8a64a33d505261e6ec36ae0b08fefbb34b3c5c2e0c87bdb9a09a2"
    },
    {
      "label": "Fund PqAccount Smart Account (5 XLM)",
      "method": "transfer",
      "hash": "bfccd2b78908bafb5dadcc814a4413a027d6c6b348e8198d99d294b8c0bfffc0",
      "ledger": 6436135,
      "minResourceFeeStroops": "11085",
      "txByteSize": 976,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/bfccd2b78908bafb5dadcc814a4413a027d6c6b348e8198d99d294b8c0bfffc0"
    },
    {
      "label": "LIVE PqAccount::__check_auth (Hybrid Ed25519+ML-DSA-65 -> W...)",
      "method": "deposit_muxed",
      "hash": "b20b345764d2a27c3236b0a28b0c4f11e5b5634992531b99484f5aba90476264",
      "ledger": 6436137,
      "minResourceFeeStroops": "30869",
      "txByteSize": 6888,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/b20b345764d2a27c3236b0a28b0c4f11e5b5634992531b99484f5aba90476264"
    },
    {
      "label": "v3.0 Bind QuantumMux NUMS Q-Day Canary + secp256r1 Passkey Auto-Lockdown to PqAccount",
      "method": "bind_qday_canary",
      "hash": "419b5cca67d0a6864aef0d1c54935aa1a91f9e9375de3e04e723c471daea0a39",
      "ledger": 6436138,
      "minResourceFeeStroops": "40324",
      "txByteSize": 5676,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/419b5cca67d0a6864aef0d1c54935aa1a91f9e9375de3e04e723c471daea0a39"
    }
  ],
  "breachProofs": [
    {
      "label": "Forged Proof-of-Shor vs Ed25519 NUMS Canary",
      "method": "prove_ed25519_broken",
      "blocked": true,
      "rpcError": "HostError"
    },
    {
      "label": "Forged Proof-of-Shor vs NIST P-256 (secp256r1) NUMS Canary",
      "method": "prove_secp256r1_broken",
      "blocked": true,
      "rpcError": "HostError"
    },
    {
      "label": "Double-Claim Replay on Merkle Leaf #0",
      "method": "claim_pq_merkle_leaf",
      "blocked": true,
      "rpcError": "HostError"
    },
    {
      "label": "Revoked Ed25519 Session Replay",
      "method": "spend_session_ed25519",
      "blocked": true,
      "rpcError": "HostError"
    },
    {
      "label": "Tampered ML-DSA-65 Signature",
      "method": "withdraw_pq",
      "blocked": true,
      "rpcError": "HostError"
    }
  ]
} as const;


// ---- Pure-Browser SEP-23 CAP-84 W... Muxed Contract StrKey Codec ----
const B32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const VERSION_CONTRACT = 2 << 3; // 0x10 ('C')
const VERSION_MUXED_CONTRACT = 22 << 3; // 0xb0 ('W')

function crc16Xmodem(bytes: Uint8Array): number {
  let crc = 0x0000;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc;
}

function base32Encode(data: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (let i = 0; i < data.length; i++) {
    value = (value << 8) | data[i];
    bits += 8;
    while (bits >= 5) {
      out += B32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += B32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

function base32Decode(str: string): Uint8Array {
  const clean = str.trim().toUpperCase().replace(/=+$/, "");
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = B32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) throw new Error(`Invalid Base32 char: ${clean[i]}`);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

function encodeStrKey(versionByte: number, payload: Uint8Array): string {
  const body = new Uint8Array(1 + payload.length);
  body[0] = versionByte;
  body.set(payload, 1);
  const crc = crc16Xmodem(body);
  const full = new Uint8Array(body.length + 2);
  full.set(body);
  full[body.length] = crc & 0xff;
  full[body.length + 1] = (crc >>> 8) & 0xff;
  return base32Encode(full);
}

function decodeStrKey(str: string, expectedVersion: number): Uint8Array {
  const raw = base32Decode(str);
  if (raw.length < 4) throw new Error("StrKey too short");
  const version = raw[0];
  if (version !== expectedVersion) {
    throw new Error(`Unexpected version byte 0x${version.toString(16)}`);
  }
  const body = raw.subarray(0, raw.length - 2);
  const expectedCrc = raw[raw.length - 2] | (raw[raw.length - 1] << 8);
  const actualCrc = crc16Xmodem(body);
  if (expectedCrc !== actualCrc) throw new Error("Invalid CRC16-XModem checksum");
  return body.subarray(1);
}

export function encodeCap84WAddress(contractId: string, subId: bigint): string {
  if (subId <= 0n || subId > 0xffff_ffff_ffff_ffffn) {
    throw new Error("sub_id must be between 1 and 2^64 - 1");
  }
  const contractBytes = decodeStrKey(contractId, VERSION_CONTRACT);
  if (contractBytes.length !== 32) {
    throw new Error("Invalid Stellar Contract ID length");
  }
  const payload = new Uint8Array(40);
  payload.set(contractBytes, 0);
  const view = new DataView(payload.buffer);
  view.setBigUint64(32, subId, false);
  return encodeStrKey(VERSION_MUXED_CONTRACT, payload);
}

export function decodeCap84WAddress(wAddress: string): {
  contractId: string;
  subId: bigint;
  namespace: "managed" | "self-derived-bit63";
} {
  const payload = decodeStrKey(wAddress, VERSION_MUXED_CONTRACT);
  if (payload.length !== 40) {
    throw new Error("Invalid CAP-84 W... payload length");
  }
  const contractId = encodeStrKey(VERSION_CONTRACT, payload.subarray(0, 32));
  const view = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
  const subId = view.getBigUint64(32, false);
  const isBit63 = (subId & (1n << 63n)) !== 0n;
  return {
    contractId,
    subId,
    namespace: isBit63 ? "self-derived-bit63" : "managed",
  };
}

export function formatXlm(stroops: string | number | bigint): string {
  const v = Number(BigInt(stroops)) / 1e7;
  return v.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
