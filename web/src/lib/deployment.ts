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
  "version": "2.3.0",
  "network": "Stellar Testnet (Protocol 30)",
  "rpcUrl": "https://soroban-testnet.stellar.org",
  "networkPassphrase": "Test SDF Network ; September 2015",
  "deployedAt": "2026-12-18T11:03:26.639Z",
  "deployerAddress": "GCWYWCVPJDHPZBUFR7PISNNV7J2AFLXABFPNWUUJRZD7SYDXT3SHTQT5",
  "xlmSacAddress": "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  "contracts": {
    "quantumMux": {
      "contractId": "CAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6APFE",
      "explorerUrl": "https://stellar.expert/explorer/testnet/contract/CAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6APFE",
      "wasmSizeBytes": 52442,
      "exportedFunctions": 47
    },
    "pqAccount": {
      "contractId": "CCKAL4JDNB4KFAWUNHWT6JFMXIYTWDGLMCO45TJKLKVBYKVUOVYED7IL",
      "explorerUrl": "https://stellar.expert/explorer/testnet/contract/CCKAL4JDNB4KFAWUNHWT6JFMXIYTWDGLMCO45TJKLKVBYKVUOVYED7IL",
      "wasmSizeBytes": 10362,
      "exportedFunctions": 6,
      "liveCheckAuthTxHash": "75b7fb3663b958303760207d0b9c3558d79036e3f09f5c8a506fc74342434beb",
      "liveCheckAuthExplorerUrl": "https://stellar.expert/explorer/testnet/tx/75b7fb3663b958303760207d0b9c3558d79036e3f09f5c8a506fc74342434beb",
      "state": {
        "mode": "HybridEd25519AndPq",
        "allowContractDeploy": false,
        "frozen": false,
        "pqPkPrefixHex": "4f41fa6e67394e86eaca114303968100",
        "ed25519PkHex": "4c1c338400890a5eaeb6cd23f2eb3511128ef822b3e5a5edbc95417de207c50c"
      }
    }
  },
  "subAccounts": [
    {
      "subId": "1001",
      "label": "Institutional Treasury",
      "type": "managed",
      "wAddress": "WAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6AAAAAAAAAAAD5GMS4",
      "xlmBalanceStroops": "770000000",
      "pqPkPrefixHex": "5711240a877f30c3fdb626b3b8c772de"
    },
    {
      "subId": "1002",
      "label": "Market Desk",
      "type": "managed",
      "wAddress": "WAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6AAAAAAAAAAAD5L5B4",
      "xlmBalanceStroops": "400000000",
      "pqPkPrefixHex": "f1f0eceacf607101409f73840e188270"
    },
    {
      "subId": "18108135230290712884",
      "label": "Alice Sovereign PQ",
      "type": "self-derived-bit63",
      "wAddress": "WAXJOXPTUMTCT7MKHVRVKX2L4EAEO6T3W2FG2IT3BNDNIJX47FT6B62NAUGQUNWZGS2B6",
      "xlmBalanceStroops": "150000000",
      "pqPkPrefixHex": "7454e0f379ea1c0259b5c59227810ccd"
    }
  ],
  "guardians1001": {
    "threshold": 2,
    "totalGuardians": 3,
    "timelockSeconds": 3600,
    "guardianHashPrefixes": [
      "4a3dd8db67757498da400294",
      "ab9d614e0f82a1b66f07a36d",
      "2d2f35d63c844c52d2f864d1"
    ]
  },
  "liveSolvencyAudit": {
    "is_solvent": true,
    "ledger_sequence": 6313629,
    "ledger_timestamp": "1797591800",
    "live_balance": "1320000000",
    "token": "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
    "total_accounted": "1320000000",
    "unattributed_direct_deposits": "0"
  },
  "liveVaultStats": {
    "admin_nonce": "2",
    "sub_account_count": "3",
    "total_internal_clearings": "2",
    "total_muxed_deposits": "2",
    "total_pq_verifications": "10",
    "total_session_spends": "1"
  },
  "transactions": [
    {
      "label": "Register Managed Sub-Account #1001 (Dual ML-DSA-65)",
      "method": "register_managed_sub",
      "hash": "9b105bc97d971655f2fae87b69959dc51c315a736763142418f4151b7f1e1f7b",
      "ledger": 6313615,
      "minResourceFeeStroops": "1642009",
      "txByteSize": 12152,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/9b105bc97d971655f2fae87b69959dc51c315a736763142418f4151b7f1e1f7b"
    },
    {
      "label": "Register Managed Sub-Account #1002 (Dual ML-DSA-65)",
      "method": "register_managed_sub",
      "hash": "14d22783f17b2f72152080bab42f4e52d2741ef548448a37c2f2071829f4a832",
      "ledger": 6313617,
      "minResourceFeeStroops": "1633642",
      "txByteSize": 12136,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/14d22783f17b2f72152080bab42f4e52d2741ef548448a37c2f2071829f4a832"
    },
    {
      "label": "Permissionless Self-Derived PQ Sub-Account (Bit-63 Namespace)",
      "method": "register_self_pq",
      "hash": "d426888deaba5c49797833e173cba38215fafc16327a86e34e1dd25187c92389",
      "ledger": 6313618,
      "minResourceFeeStroops": "1630281",
      "txByteSize": 7664,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/d426888deaba5c49797833e173cba38215fafc16327a86e34e1dd25187c92389"
    },
    {
      "label": "CAP-84 W... Deposit 150 XLM into #1001",
      "method": "deposit_muxed",
      "hash": "b71e44d940a64fcf4eb7faab7b4792b2099faa956f1632146c997b1b5bfc8b18",
      "ledger": 6313619,
      "minResourceFeeStroops": "899376",
      "txByteSize": 1916,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/b71e44d940a64fcf4eb7faab7b4792b2099faa956f1632146c997b1b5bfc8b18"
    },
    {
      "label": "Amortized Batch PQ Clearing: 1 ML-DSA-65 Sig -> 2 W... Sub-Accounts (50 XLM)",
      "method": "batch_transfer_internal_pq",
      "hash": "1864e9072ff33573370f0ae28aeea898ba5c425235a965ba2ed059fd0453ba2b",
      "ledger": 6313620,
      "minResourceFeeStroops": "467926",
      "txByteSize": 6364,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/1864e9072ff33573370f0ae28aeea898ba5c425235a965ba2ed059fd0453ba2b"
    },
    {
      "label": "CAP-87 Native ML-DSA-65 Withdrawal 20 XLM (#1001)",
      "method": "withdraw_pq",
      "hash": "ae6c6786414c0c1a2153b79cd35cf06a3c2b816f310ffed5b13249cddf4ded32",
      "ledger": 6313621,
      "minResourceFeeStroops": "30334",
      "txByteSize": 5964,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/ae6c6786414c0c1a2153b79cd35cf06a3c2b816f310ffed5b13249cddf4ded32"
    },
    {
      "label": "Configure 2-of-3 Post-Quantum Guardians (3600s Timelock) on #1001",
      "method": "set_guardians_pq",
      "hash": "2425f0624d1b699b6d4d31bffc23f9ca31c3f53d7f47e518311446f4fbb43f2f",
      "ledger": 6313622,
      "minResourceFeeStroops": "257173",
      "txByteSize": 5496,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/2425f0624d1b699b6d4d31bffc23f9ca31c3f53d7f47e518311446f4fbb43f2f"
    },
    {
      "label": "Master ML-DSA-65 Authorizes Scoped Ed25519 Session Key",
      "method": "authorize_session_pq",
      "hash": "d96cefe90f35c9b438517632537f338a5103fb3a53469129f1ba5ea037ba4af1",
      "ledger": 6313623,
      "minResourceFeeStroops": "336263",
      "txByteSize": 5356,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/d96cefe90f35c9b438517632537f338a5103fb3a53469129f1ba5ea037ba4af1"
    },
    {
      "label": "Scoped Ed25519 Session Spend 3 XLM",
      "method": "spend_session_ed25519",
      "hash": "4fc07f606f65aa295216ce463b7ac0145717a44418b4558033d8aa6d58f2c626",
      "ledger": 6313624,
      "minResourceFeeStroops": "24277",
      "txByteSize": 1760,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/4fc07f606f65aa295216ce463b7ac0145717a44418b4558033d8aa6d58f2c626"
    },
    {
      "label": "1-TX Master ML-DSA-65 Kill Switch Revokes Compromised Ed25519 Session",
      "method": "revoke_session_pq",
      "hash": "16ad4cf35ca181364c139fe745a471822611da51670fb19718e3dfaadda0069a",
      "ledger": 6313626,
      "minResourceFeeStroops": "21751",
      "txByteSize": 5180,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/16ad4cf35ca181364c139fe745a471822611da51670fb19718e3dfaadda0069a"
    },
    {
      "label": "Fund PqAccount CAP-87 Smart Account with 5 XLM",
      "method": "transfer",
      "hash": "12fed0d47fa52ba93f52e337dce8a1ec940cc5744cad0cfeaf5c9f86c50c1967",
      "ledger": 6313628,
      "minResourceFeeStroops": "673715",
      "txByteSize": 976,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/12fed0d47fa52ba93f52e337dce8a1ec940cc5744cad0cfeaf5c9f86c50c1967"
    },
    {
      "label": "LIVE PqAccount::__check_auth (Hybrid Ed25519+ML-DSA-65) -> CAP-84 W... Deposit 5 XLM to #1002",
      "method": "deposit_muxed",
      "hash": "75b7fb3663b958303760207d0b9c3558d79036e3f09f5c8a506fc74342434beb",
      "ledger": 6313629,
      "minResourceFeeStroops": "30822",
      "txByteSize": 6848,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/75b7fb3663b958303760207d0b9c3558d79036e3f09f5c8a506fc74342434beb"
    }
  ],
  "breachProofs": [
    {
      "label": "Quantum Breach #1: Stolen Ed25519 tries 50 XLM drain (exceeds 5 XLM cap)",
      "method": "spend_session_ed25519",
      "blocked": true,
      "rpcError": "HostError: Error(Contract, #24)"
    },
    {
      "label": "Quantum Breach #2: 1-bit Tampered ML-DSA-65 Sig panics in Protocol 30 CAP-87 Host",
      "method": "withdraw_pq",
      "blocked": true,
      "rpcError": "HostError: Error(Crypto, InvalidInput)"
    },
    {
      "label": "Quantum Breach #3: Post-Kill-Switch 1-stroop spend with stolen Ed25519 REJECTED",
      "method": "spend_session_ed25519",
      "blocked": true,
      "rpcError": "HostError: Error(Contract, #21)"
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
  if (subId < 0n || subId > 0xffff_ffff_ffff_ffffn) {
    throw new Error("sub_id must fit in unsigned 64-bit integer");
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
