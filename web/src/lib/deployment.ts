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
  "version": "2.2.0",
  "network": "Stellar Testnet (Protocol 30)",
  "rpcUrl": "https://soroban-testnet.stellar.org",
  "networkPassphrase": "Test SDF Network ; September 2015",
  "deployedAt": "2026-12-18T10:51:03.285Z",
  "deployerAddress": "GCWYWCVPJDHPZBUFR7PISNNV7J2AFLXABFPNWUUJRZD7SYDXT3SHTQT5",
  "xlmSacAddress": "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  "contracts": {
    "quantumMux": {
      "contractId": "CCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QOZTV",
      "explorerUrl": "https://stellar.expert/explorer/testnet/contract/CCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QOZTV",
      "wasmSizeBytes": 51932,
      "exportedFunctions": 47
    },
    "pqAccount": {
      "contractId": "CBXOWUIXPKOCZ5ZLX7WAEOAU34K65XUIRD3GXNFGIQ4VATQH6TGVAGAU",
      "explorerUrl": "https://stellar.expert/explorer/testnet/contract/CBXOWUIXPKOCZ5ZLX7WAEOAU34K65XUIRD3GXNFGIQ4VATQH6TGVAGAU",
      "wasmSizeBytes": 10067,
      "exportedFunctions": 6,
      "liveCheckAuthTxHash": "4259c5657666d93f89e807cbad6d36e84f231bba5e007c09ab5ee41a2f05cbd7",
      "liveCheckAuthExplorerUrl": "https://stellar.expert/explorer/testnet/tx/4259c5657666d93f89e807cbad6d36e84f231bba5e007c09ab5ee41a2f05cbd7",
      "state": {
        "mode": "HybridEd25519AndPq",
        "allowContractDeploy": false,
        "frozen": false,
        "pqPkPrefixHex": "44fe14eef3e794086d262e18cfbde389",
        "ed25519PkHex": "0d5127cb0c8d3c741766ad3f7fb363809a96783c585e55e7581be2f023e9279b"
      }
    }
  },
  "subAccounts": [
    {
      "subId": "1001",
      "label": "Institutional Treasury",
      "type": "managed",
      "wAddress": "WCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QOAAAAAAAAAAD5F3EM",
      "xlmBalanceStroops": "770000000",
      "pqPkPrefixHex": "17a4efd3eb30c6dde2ae6a0d7af48863"
    },
    {
      "subId": "1002",
      "label": "Market Desk",
      "type": "managed",
      "wAddress": "WCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QOAAAAAAAAAAD5IKXM",
      "xlmBalanceStroops": "400000000",
      "pqPkPrefixHex": "314d9e5d86de43e521d25d4e9d70bec9"
    },
    {
      "subId": "18217555767115567189",
      "label": "Alice Sovereign PQ",
      "type": "self-derived-bit63",
      "wAddress": "WCLYZEFWCEXNSVQAFMATG6WFFIM43T322WE36FLZ2BPTIV3B5G7QP7GRYJZQ5SWQKUUEA",
      "xlmBalanceStroops": "150000000",
      "pqPkPrefixHex": "433523c34aa6cbbae61f3caf940ba952"
    }
  ],
  "guardians1001": {
    "threshold": 2,
    "totalGuardians": 3,
    "timelockSeconds": 3600,
    "guardianHashPrefixes": [
      "3109a1b8b246c0c8ee92df8f",
      "fde3d844835bbb1bf1eba105",
      "3c7320ec95407f5954c136ac"
    ]
  },
  "liveSolvencyAudit": {
    "is_solvent": true,
    "ledger_sequence": 6313480,
    "ledger_timestamp": "1797591055",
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
      "hash": "622b31c588c5f7870dc3d3e5f85185f997467e0f5caad8064c450f98442d3539",
      "ledger": 6313467,
      "minResourceFeeStroops": "1639925",
      "txByteSize": 12152,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/622b31c588c5f7870dc3d3e5f85185f997467e0f5caad8064c450f98442d3539"
    },
    {
      "label": "Register Managed Sub-Account #1002 (Dual ML-DSA-65)",
      "method": "register_managed_sub",
      "hash": "f61ac34c4d0cbdca515738b15dd36f78de50fb8a67474c0890b86cdc2ef9e438",
      "ledger": 6313468,
      "minResourceFeeStroops": "1631568",
      "txByteSize": 12136,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/f61ac34c4d0cbdca515738b15dd36f78de50fb8a67474c0890b86cdc2ef9e438"
    },
    {
      "label": "Permissionless Self-Derived PQ Sub-Account (Bit-63 Namespace)",
      "method": "register_self_pq",
      "hash": "d562224491787ba4371a16c0aa7f2b406ef78146eb12cbb15fef884468ee18a9",
      "ledger": 6313469,
      "minResourceFeeStroops": "1628205",
      "txByteSize": 7664,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/d562224491787ba4371a16c0aa7f2b406ef78146eb12cbb15fef884468ee18a9"
    },
    {
      "label": "CAP-84 W... Deposit 150 XLM into #1001",
      "method": "deposit_muxed",
      "hash": "a3c9e742dd9295628b802bb39d003a8f8426ffc1b9d70c5a28a8facddc0fb45b",
      "ledger": 6313470,
      "minResourceFeeStroops": "898237",
      "txByteSize": 1916,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/a3c9e742dd9295628b802bb39d003a8f8426ffc1b9d70c5a28a8facddc0fb45b"
    },
    {
      "label": "Amortized Batch PQ Clearing: 1 ML-DSA-65 Sig -> 2 W... Sub-Accounts (50 XLM)",
      "method": "batch_transfer_internal_pq",
      "hash": "954ea672beb7804c64539c17b1dcfcb4d151b0db3717509bea8c631cc1224954",
      "ledger": 6313471,
      "minResourceFeeStroops": "467359",
      "txByteSize": 6364,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/954ea672beb7804c64539c17b1dcfcb4d151b0db3717509bea8c631cc1224954"
    },
    {
      "label": "CAP-87 Native ML-DSA-65 Withdrawal 20 XLM (#1001)",
      "method": "withdraw_pq",
      "hash": "057b9939f315b86c7330e466fdd0b15ba3bc44cbe32d2f818fc5b5ee4c00e399",
      "ledger": 6313472,
      "minResourceFeeStroops": "30307",
      "txByteSize": 5964,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/057b9939f315b86c7330e466fdd0b15ba3bc44cbe32d2f818fc5b5ee4c00e399"
    },
    {
      "label": "Configure 2-of-3 Post-Quantum Guardians (3600s Timelock) on #1001",
      "method": "set_guardians_pq",
      "hash": "db8c0171e41ee5b02f819d5552df6f817df0b8f4906f8b065f96ae0ec412e73c",
      "ledger": 6313473,
      "minResourceFeeStroops": "256948",
      "txByteSize": 5496,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/db8c0171e41ee5b02f819d5552df6f817df0b8f4906f8b065f96ae0ec412e73c"
    },
    {
      "label": "Master ML-DSA-65 Authorizes Scoped Ed25519 Session Key",
      "method": "authorize_session_pq",
      "hash": "c4c30a1db42bdb4008bd95b4b7c62cc971cdc2cfe77c5c5bbf45d7169e0978ac",
      "ledger": 6313474,
      "minResourceFeeStroops": "335961",
      "txByteSize": 5356,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/c4c30a1db42bdb4008bd95b4b7c62cc971cdc2cfe77c5c5bbf45d7169e0978ac"
    },
    {
      "label": "Scoped Ed25519 Session Spend 3 XLM",
      "method": "spend_session_ed25519",
      "hash": "42692983c78807e7fe986ff3739b31255f5656721e7793ec49b55fa9d8aa9a84",
      "ledger": 6313476,
      "minResourceFeeStroops": "24250",
      "txByteSize": 1760,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/42692983c78807e7fe986ff3739b31255f5656721e7793ec49b55fa9d8aa9a84"
    },
    {
      "label": "1-TX Master ML-DSA-65 Kill Switch Revokes Compromised Ed25519 Session",
      "method": "revoke_session_pq",
      "hash": "3976313031431293a8e4390c65511f194e512e8fd7de840eee5e8271297feea9",
      "ledger": 6313478,
      "minResourceFeeStroops": "21751",
      "txByteSize": 5180,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/3976313031431293a8e4390c65511f194e512e8fd7de840eee5e8271297feea9"
    },
    {
      "label": "Fund PqAccount CAP-87 Smart Account with 5 XLM",
      "method": "transfer",
      "hash": "f9e4dcbb5068ed8564802a84f5e375f8a3e6cfc28e96f137e051abb010e65d22",
      "ledger": 6313479,
      "minResourceFeeStroops": "673071",
      "txByteSize": 976,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/f9e4dcbb5068ed8564802a84f5e375f8a3e6cfc28e96f137e051abb010e65d22"
    },
    {
      "label": "LIVE PqAccount::__check_auth (Hybrid Ed25519+ML-DSA-65) -> CAP-84 W... Deposit 5 XLM to #1002",
      "method": "deposit_muxed",
      "hash": "4259c5657666d93f89e807cbad6d36e84f231bba5e007c09ab5ee41a2f05cbd7",
      "ledger": 6313480,
      "minResourceFeeStroops": "30826",
      "txByteSize": 6848,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/4259c5657666d93f89e807cbad6d36e84f231bba5e007c09ab5ee41a2f05cbd7"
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
