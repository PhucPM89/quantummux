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
  version: "2.0.0",
  network: "Stellar Testnet (Protocol 30)",
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: "Test SDF Network ; September 2015",
  deployedAt: "2026-12-16T15:25:15.432Z",
  deployerAddress: "GCWYWCVPJDHPZBUFR7PISNNV7J2AFLXABFPNWUUJRZD7SYDXT3SHTQT5",
  xlmSacAddress: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  contracts: {
    quantumMux: {
      contractId: "CDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGUPDG",
      explorerUrl:
        "https://stellar.expert/explorer/testnet/contract/CDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGUPDG",
      wasmSizeBytes: 49610,
      exportedFunctions: 44,
    },
    pqAccount: {
      contractId: "CAKGXUQ5JOUIKHYAFWUVL374J6KPTZC6ATBWTJZNHJAYNXYERX2ZPSIQ",
      explorerUrl:
        "https://stellar.expert/explorer/testnet/contract/CAKGXUQ5JOUIKHYAFWUVL374J6KPTZC6ATBWTJZNHJAYNXYERX2ZPSIQ",
      wasmSizeBytes: 9244,
      exportedFunctions: 5,
      liveCheckAuthTxHash:
        "db89c045d8732aac3dc8c611fb299a35c3d6d74f9b373b9f9668e25bdf3575d6",
      liveCheckAuthExplorerUrl:
        "https://stellar.expert/explorer/testnet/tx/db89c045d8732aac3dc8c611fb299a35c3d6d74f9b373b9f9668e25bdf3575d6",
      state: {
        mode: "HybridEd25519AndPq",
        allowContractDeploy: false,
        frozen: false,
        pqPkPrefixHex: "c2c919152d696fc41ef4d2ce971039b6",
        ed25519PkHex:
          "160f58fb9c2dc2de3fae24b906f48d0f502948d7634452ed08c656c26f981fb0",
      },
    },
  },
  subAccounts: [
    {
      subId: "1001",
      label: "Institutional Treasury",
      type: "managed",
      wAddress:
        "WDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGUAAAAAAAAAAD5FXKU",
      xlmBalanceStroops: "770000000",
      pqPkPrefixHex: "6d418049672605d69a276cae80dc8795",
    },
    {
      subId: "1002",
      label: "Market Desk",
      type: "managed",
      wAddress:
        "WDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGUAAAAAAAAAAD5IGZU",
      xlmBalanceStroops: "400000000",
      pqPkPrefixHex: "4491c172b94312d449ffd704e512331d",
    },
    {
      subId: "15101458165921736460",
      label: "Alice Sovereign PQ",
      type: "self-derived-bit63",
      wAddress:
        "WDKTVXOH7F7XEDMBD3TY342DH5HOMAEEZSCBPCSV4M3KDVVBICJGVUMTFAYOEL7HBR2BS",
      xlmBalanceStroops: "150000000",
      pqPkPrefixHex: "0149e3218b3350bf67ee711dece270a3",
    },
  ] as SubAccountSeed[],
  guardians1001: {
    threshold: 2,
    totalGuardians: 3,
    timelockSeconds: 3600,
    guardianHashPrefixes: [
      "e670498ee343c49b9e72afac",
      "a81a070c0ece05feb87c8d8b",
      "5841bb2e68ef91e9927ff784",
    ],
  },
  liveSolvencyAudit: {
    is_solvent: true,
    ledger_sequence: 6282211,
    ledger_timestamp: "1797434709",
    live_balance: "1320000000",
    token: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
    total_accounted: "1320000000",
    unattributed_direct_deposits: "0",
  },
  liveVaultStats: {
    admin_nonce: "2",
    sub_account_count: "3",
    total_internal_clearings: "2",
    total_muxed_deposits: "2",
    total_pq_verifications: "10",
    total_session_spends: "1",
  },
  transactions: [
    {
      label: "Register Managed Sub-Account #1001 (Dual ML-DSA-65)",
      method: "register_managed_sub",
      hash: "a73e3b0c55382878958180f49de1a504c57fa6ade7ee19fea9fbc04783c2d33f",
      ledger: 6282195,
      minResourceFeeStroops: "1222882",
      txByteSize: 12152,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/a73e3b0c55382878958180f49de1a504c57fa6ade7ee19fea9fbc04783c2d33f",
    },
    {
      label: "Register Managed Sub-Account #1002 (Dual ML-DSA-65)",
      method: "register_managed_sub",
      hash: "d6c8e02ab38cd3e115031b9d66a2c896f53d78da1c70ca8ea0d59e24ded2edf4",
      ledger: 6282197,
      minResourceFeeStroops: "1216679",
      txByteSize: 12136,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/d6c8e02ab38cd3e115031b9d66a2c896f53d78da1c70ca8ea0d59e24ded2edf4",
    },
    {
      label: "Permissionless Self-Derived PQ Sub-Account (Bit-63 Namespace)",
      method: "register_self_pq",
      hash: "5869124a9aadae5f9c25cb3038547d4acec8142a3760ff8fb4009051df2d8f19",
      ledger: 6282199,
      minResourceFeeStroops: "1211882",
      txByteSize: 7664,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/5869124a9aadae5f9c25cb3038547d4acec8142a3760ff8fb4009051df2d8f19",
    },
    {
      label: "CAP-84 W... Deposit 150 XLM into #1001",
      method: "deposit_muxed",
      hash: "85eedc590ee7751a1e31400644caa74bbd6d55aab03b62bad0340c071bf9bee0",
      ledger: 6282200,
      minResourceFeeStroops: "669975",
      txByteSize: 1916,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/85eedc590ee7751a1e31400644caa74bbd6d55aab03b62bad0340c071bf9bee0",
    },
    {
      label: "Amortized Batch PQ Clearing: 1 ML-DSA-65 Sig -> 2 W... Sub-Accounts (50 XLM)",
      method: "batch_transfer_internal_pq",
      hash: "7c59a18ef5290e8c83f7721ad64bb46347a5d73b4b36a78302dd8aabc5e9b03c",
      ledger: 6282201,
      minResourceFeeStroops: "353939",
      txByteSize: 6364,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/7c59a18ef5290e8c83f7721ad64bb46347a5d73b4b36a78302dd8aabc5e9b03c",
    },
    {
      label: "CAP-87 Native ML-DSA-65 Withdrawal 20 XLM (#1001)",
      method: "withdraw_pq",
      hash: "63d0a8873b19d8fc147b5d5b62f45f1949f1e3a0563fde2cb3b2ce2139c1d1d6",
      ledger: 6282202,
      minResourceFeeStroops: "30299",
      txByteSize: 5964,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/63d0a8873b19d8fc147b5d5b62f45f1949f1e3a0563fde2cb3b2ce2139c1d1d6",
    },
    {
      label: "Configure 2-of-3 Post-Quantum Guardians (3600s Timelock) on #1001",
      method: "set_guardians_pq",
      hash: "a249627f09e2223b19e69510f69ac192ae8a215010a570e00268ff3a06d46b15",
      ledger: 6282203,
      minResourceFeeStroops: "195110",
      txByteSize: 5384,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/a249627f09e2223b19e69510f69ac192ae8a215010a570e00268ff3a06d46b15",
    },
    {
      label: "Master ML-DSA-65 Authorizes Scoped Ed25519 Session Key",
      method: "authorize_session_pq",
      hash: "25fd3d143a8424b6cafafaaafb200029a52ae0fe2b4e37024dcd796467a20962",
      ledger: 6282204,
      minResourceFeeStroops: "240411",
      txByteSize: 5356,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/25fd3d143a8424b6cafafaaafb200029a52ae0fe2b4e37024dcd796467a20962",
    },
    {
      label: "Scoped Ed25519 Session Spend 3 XLM",
      method: "spend_session_ed25519",
      hash: "6baffafab8f106b1b26a1c0aa06b64df8212a33b2f206376f5c0c0e1380d4d44",
      ledger: 6282206,
      minResourceFeeStroops: "24227",
      txByteSize: 1760,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/6baffafab8f106b1b26a1c0aa06b64df8212a33b2f206376f5c0c0e1380d4d44",
    },
    {
      label: "1-TX Master ML-DSA-65 Kill Switch Revokes Compromised Ed25519 Session",
      method: "revoke_session_pq",
      hash: "eff84e3e6fa335d97bb0176da4cdbb2d29a7cfa962787bdf1fda5cab53d856de",
      ledger: 6282208,
      minResourceFeeStroops: "21733",
      txByteSize: 5180,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/eff84e3e6fa335d97bb0176da4cdbb2d29a7cfa962787bdf1fda5cab53d856de",
    },
    {
      label: "Fund PqAccount CAP-87 Smart Account with 5 XLM",
      method: "transfer",
      hash: "aa1d0e20ed84097056c1432467f6c39cc87f0972fa73793f1e17b8aff56386bf",
      ledger: 6282210,
      minResourceFeeStroops: "500586",
      txByteSize: 976,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/aa1d0e20ed84097056c1432467f6c39cc87f0972fa73793f1e17b8aff56386bf",
    },
    {
      label: "LIVE PqAccount::__check_auth (Hybrid Ed25519+ML-DSA-65) -> CAP-84 W... Deposit 5 XLM",
      method: "deposit_muxed",
      hash: "db89c045d8732aac3dc8c611fb299a35c3d6d74f9b373b9f9668e25bdf3575d6",
      ledger: 6282211,
      minResourceFeeStroops: "30768",
      txByteSize: 6848,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/db89c045d8732aac3dc8c611fb299a35c3d6d74f9b373b9f9668e25bdf3575d6",
    },
  ] as LiveTxRecord[],
  breachProofs: [
    {
      label: "Quantum Breach #1: Stolen Ed25519 tries 50 XLM drain (exceeds 5 XLM cap)",
      method: "spend_session_ed25519",
      blocked: true,
      rpcError: "HostError: Error(Contract, #24) — SessionLimitExceeded",
    },
    {
      label: "Quantum Breach #2: 1-bit Tampered ML-DSA-65 Sig panics in Protocol 30 CAP-87 Host",
      method: "withdraw_pq",
      blocked: true,
      rpcError: "HostError: Error(Crypto, InvalidInput) — ml_dsa_65_verify trap",
    },
    {
      label: "Quantum Breach #3: Post-Kill-Switch 1-stroop spend with stolen Ed25519 REJECTED",
      method: "spend_session_ed25519",
      blocked: true,
      rpcError: "HostError: Error(Contract, #21) — SessionRevoked",
    },
  ] as BreachProof[],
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
