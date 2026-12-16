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
  network: "Stellar Testnet (Protocol 30)",
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: "Test SDF Network ; September 2015",
  deployedAt: "2026-12-16T14:28:51.272Z",
  deployerAddress: "GCWYWCVPJDHPZBUFR7PISNNV7J2AFLXABFPNWUUJRZD7SYDXT3SHTQT5",
  xlmSacAddress: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  contracts: {
    quantumMux: {
      contractId: "CCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JFY3I",
      explorerUrl:
        "https://stellar.expert/explorer/testnet/contract/CCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JFY3I",
      wasmSizeBytes: 37286,
      exportedFunctions: 33,
    },
    pqAccount: {
      contractId: "CCSEC3HOPQ3PFSMZUXWADZRV4AJMY62H3OGLDFP22NHM2UH5V675AOD4",
      explorerUrl:
        "https://stellar.expert/explorer/testnet/contract/CCSEC3HOPQ3PFSMZUXWADZRV4AJMY62H3OGLDFP22NHM2UH5V675AOD4",
      wasmSizeBytes: 9244,
      exportedFunctions: 5,
      state: {
        mode: "HybridEd25519AndPq",
        allowContractDeploy: false,
        frozen: false,
        pqPkPrefixHex: "e8284d8442f5760216a04477a6b5baf8",
        ed25519PkHex:
          "34907a869ee20d346a77c496ec29805b1ce78c7e1033dc3d3086322672eeeaaa",
      },
    },
  },
  subAccounts: [
    {
      subId: "1001",
      label: "Institutional Treasury",
      type: "managed",
      wAddress:
        "WCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JEAAAAAAAAAAD5H4P6",
      xlmBalanceStroops: "870000000",
      pqPkPrefixHex: "29f29d52a40736af26b76771fb2dacf9",
    },
    {
      subId: "1002",
      label: "Market Desk",
      type: "managed",
      wAddress:
        "WCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JEAAAAAAAAAAD5KN46",
      xlmBalanceStroops: "400000000",
      pqPkPrefixHex: "4e339bc0e5ab84fc006b2240aa8a81f8",
    },
    {
      subId: "10426879742424007451",
      label: "Alice Sovereign PQ",
      type: "self-derived-bit63",
      wAddress:
        "WCGS7S4W46VO4SUUNA2667MBDKOTVR6CTKGXB6BLDTA6Y43UGY6JFEFTW7Q3VZSDDPY74",
      xlmBalanceStroops: "0",
      pqPkPrefixHex: "fc30db1bdfd82cade18aef76a139ed66",
    },
  ] as SubAccountSeed[],
  liveSolvencyAudit: {
    is_solvent: true,
    ledger_sequence: 6281534,
    ledger_timestamp: "1797431324",
    live_balance: "1270000000",
    token: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
    total_accounted: "1270000000",
    unattributed_direct_deposits: "0",
  },
  liveVaultStats: {
    admin_nonce: "2",
    sub_account_count: "3",
    total_internal_clearings: "1",
    total_muxed_deposits: "1",
    total_pq_verifications: "9",
    total_session_spends: "1",
  },
  transactions: [
    {
      label: "Register Managed Sub-Account #1001 (Dual ML-DSA-65)",
      method: "register_managed_sub",
      hash: "6bc582d428fada1327bd54ee096aa3a007b27518e7c5d7e8de80999de7525de1",
      ledger: 6281520,
      minResourceFeeStroops: "1203628",
      txByteSize: 12152,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/6bc582d428fada1327bd54ee096aa3a007b27518e7c5d7e8de80999de7525de1",
    },
    {
      label: "Register Managed Sub-Account #1002 (Dual ML-DSA-65)",
      method: "register_managed_sub",
      hash: "a51626f5c01e01931669a5d8951d6e4503720150b4d25a52b75fda4272989521",
      ledger: 6281522,
      minResourceFeeStroops: "1197522",
      txByteSize: 12136,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/a51626f5c01e01931669a5d8951d6e4503720150b4d25a52b75fda4272989521",
    },
    {
      label: "Permissionless Self-Derived PQ Sub-Account (Bit-63 Namespace)",
      method: "register_self_pq",
      hash: "7594924686d2d78ab0e43a65eb844f0f37b80756d00138ee3697ce212e74a87a",
      ledger: 6281525,
      minResourceFeeStroops: "1192663",
      txByteSize: 7664,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/7594924686d2d78ab0e43a65eb844f0f37b80756d00138ee3697ce212e74a87a",
    },
    {
      label: "CAP-84 W... Deposit 150 XLM into #1001",
      method: "deposit_muxed",
      hash: "e959d5f5f8fe491c0a1db4761eb7447ff119c082e0d8e95564972351980d353f",
      ledger: 6281526,
      minResourceFeeStroops: "659423",
      txByteSize: 1916,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/e959d5f5f8fe491c0a1db4761eb7447ff119c082e0d8e95564972351980d353f",
    },
    {
      label: "Zero-Rent Internal PQ Clearing 40 XLM (#1001 -> #1002)",
      method: "transfer_internal_pq",
      hash: "f99159a55b3750d2f4ef720b8e85511f87a4e1d16349a4a8e55c2c7659e3439a",
      ledger: 6281527,
      minResourceFeeStroops: "264841",
      txByteSize: 5840,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/f99159a55b3750d2f4ef720b8e85511f87a4e1d16349a4a8e55c2c7659e3439a",
    },
    {
      label: "CAP-87 Native ML-DSA-65 Withdrawal 20 XLM (#1001)",
      method: "withdraw_pq",
      hash: "159c761da7643a5780b0b56d1a1d0ce2d519a3e71b7a6cd63bb5efe0c67a8b4d",
      ledger: 6281529,
      minResourceFeeStroops: "30269",
      txByteSize: 5964,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/159c761da7643a5780b0b56d1a1d0ce2d519a3e71b7a6cd63bb5efe0c67a8b4d",
    },
    {
      label: "Master ML-DSA-65 Authorizes Scoped Ed25519 Session Key",
      method: "authorize_session_pq",
      hash: "94a6dfc4c5d7fb6cf4959d8c0d19ac10fbaf50bb2b904ee19eed4705d6f1f725",
      ledger: 6281530,
      minResourceFeeStroops: "236878",
      txByteSize: 5356,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/94a6dfc4c5d7fb6cf4959d8c0d19ac10fbaf50bb2b904ee19eed4705d6f1f725",
    },
    {
      label: "Scoped Ed25519 Session Spend 3 XLM",
      method: "spend_session_ed25519",
      hash: "f09dceb32893005ccf997fc3f91fe52a7c1c377f728d0c18de8520d0abadab14",
      ledger: 6281532,
      minResourceFeeStroops: "24195",
      txByteSize: 1760,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/f09dceb32893005ccf997fc3f91fe52a7c1c377f728d0c18de8520d0abadab14",
    },
    {
      label: "1-TX Master ML-DSA-65 Kill Switch Revokes Compromised Ed25519 Session",
      method: "revoke_session_pq",
      hash: "a03d92260df6bcf645b43dabbbd2f523e0f8586dda354f70bd01619bd160cf8b",
      ledger: 6281534,
      minResourceFeeStroops: "21707",
      txByteSize: 5180,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/a03d92260df6bcf645b43dabbbd2f523e0f8586dda354f70bd01619bd160cf8b",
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
  view.setBigUint64(32, subId, false); // big-endian u64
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
