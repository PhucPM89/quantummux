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
  version: "2.1.0",
  network: "Stellar Testnet (Protocol 30)",
  rpcUrl: "https://soroban-testnet.stellar.org",
  networkPassphrase: "Test SDF Network ; September 2015",
  deployedAt: "2026-12-16T15:47:40.977Z",
  deployerAddress: "GCWYWCVPJDHPZBUFR7PISNNV7J2AFLXABFPNWUUJRZD7SYDXT3SHTQT5",
  xlmSacAddress: "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  contracts: {
    quantumMux: {
      contractId: "CCIF4H5QKK2GRGW4NQ7YKB2HPKKFQC7D32BX5HWLYIRLZEJAYYKVIELB",
      explorerUrl:
        "https://stellar.expert/explorer/testnet/contract/CCIF4H5QKK2GRGW4NQ7YKB2HPKKFQC7D32BX5HWLYIRLZEJAYYKVIELB",
      wasmSizeBytes: 49944,
      exportedFunctions: 44,
    },
    pqAccount: {
      contractId: "CDDQ7HDLRSEPBLYK4PQYRM76E5QWZFPOIHKC5RNLQD2TLRGKNXURU2AZ",
      explorerUrl:
        "https://stellar.expert/explorer/testnet/contract/CDDQ7HDLRSEPBLYK4PQYRM76E5QWZFPOIHKC5RNLQD2TLRGKNXURU2AZ",
      wasmSizeBytes: 9244,
      exportedFunctions: 5,
      liveCheckAuthTxHash:
        "32a6dff7ca08e884e155a2b7f3d6b19e845c365802c5e511346d48a17a40606c",
      liveCheckAuthExplorerUrl:
        "https://stellar.expert/explorer/testnet/tx/32a6dff7ca08e884e155a2b7f3d6b19e845c365802c5e511346d48a17a40606c",
      state: {
        mode: "HybridEd25519AndPq",
        allowContractDeploy: false,
        frozen: false,
        pqPkPrefixHex: "34c71cd469716a10c18f67b8454c0e97",
        ed25519PkHex:
          "519c8c812107171f7dd607d5c61a924c467c3f9d443592d76875c8e8e15a6c30",
      },
    },
  },
  subAccounts: [
    {
      subId: "1001",
      label: "Institutional Treasury",
      type: "managed",
      wAddress:
        "WCIF4H5QKK2GRGW4NQ7YKB2HPKKFQC7D32BX5HWLYIRLZEJAYYKVIAAAAAAAAAAD5GFOS",
      xlmBalanceStroops: "770000000",
      pqPkPrefixHex: "ede3b2ab689834b18e8ab246aaffbe74",
    },
    {
      subId: "1002",
      label: "Market Desk",
      type: "managed",
      wAddress:
        "WCIF4H5QKK2GRGW4NQ7YKB2HPKKFQC7D32BX5HWLYIRLZEJAYYKVIAAAAAAAAAAD5LU5S",
      xlmBalanceStroops: "400000000",
      pqPkPrefixHex: "2dfbcc6207840d52e8abc844d811abce",
    },
    {
      subId: "16746100995576964333",
      label: "Alice Sovereign PQ",
      type: "self-derived-bit63",
      wAddress:
        "WCIF4H5QKK2GRGW4NQ7YKB2HPKKFQC7D32BX5HWLYIRLZEJAYYKVJ2DGDIQX4LRE5UUAS",
      xlmBalanceStroops: "150000000",
      pqPkPrefixHex: "e28e7d4a9412fa8d05a46a8b853f9ad8",
    },
  ] as SubAccountSeed[],
  guardians1001: {
    threshold: 2,
    totalGuardians: 3,
    timelockSeconds: 3600,
    guardianHashPrefixes: [
      "5d05bb02496319ec54eafcc2",
      "1939b5665745307b78744047",
      "7094e540e6398f1478841a3a",
    ],
  },
  liveSolvencyAudit: {
    is_solvent: true,
    ledger_sequence: 6282480,
    ledger_timestamp: "1797436054",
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
      hash: "abbd75ea700e8506a2ee1a136a788dcb9c48a36a774d6c51c88e25a71eadb27d",
      ledger: 6282465,
      minResourceFeeStroops: "1230157",
      txByteSize: 12152,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/abbd75ea700e8506a2ee1a136a788dcb9c48a36a774d6c51c88e25a71eadb27d",
    },
    {
      label: "Register Managed Sub-Account #1002 (Dual ML-DSA-65)",
      method: "register_managed_sub",
      hash: "ded3e5fb284e0dd41f6ecc7d73dad88afc8fd2672109e645da81d066c6414639",
      ledger: 6282467,
      minResourceFeeStroops: "1223917",
      txByteSize: 12136,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/ded3e5fb284e0dd41f6ecc7d73dad88afc8fd2672109e645da81d066c6414639",
    },
    {
      label: "Permissionless Self-Derived PQ Sub-Account (Bit-63 Namespace)",
      method: "register_self_pq",
      hash: "78d80ca189d5803d5d80165986461b64629063ee14cc0d7654a017c12e2d8b0e",
      ledger: 6282469,
      minResourceFeeStroops: "1219144",
      txByteSize: 7664,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/78d80ca189d5803d5d80165986461b64629063ee14cc0d7654a017c12e2d8b0e",
    },
    {
      label: "CAP-84 W... Deposit 150 XLM into #1001",
      method: "deposit_muxed",
      hash: "02a7ab42c8bf2152b20e0b8cdbc740e2811dfa9d38f9a2bba86f822690582360",
      ledger: 6282470,
      minResourceFeeStroops: "673957",
      txByteSize: 1916,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/02a7ab42c8bf2152b20e0b8cdbc740e2811dfa9d38f9a2bba86f822690582360",
    },
    {
      label: "Amortized Batch PQ Clearing: 1 ML-DSA-65 Sig -> 2 W... Sub-Accounts (50 XLM)",
      method: "batch_transfer_internal_pq",
      hash: "3781fdba92ee11c3e518f44c4bbe6dd5f55ee175aa1fd522575a8b640b5a9679",
      ledger: 6282471,
      minResourceFeeStroops: "355916",
      txByteSize: 6364,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/3781fdba92ee11c3e518f44c4bbe6dd5f55ee175aa1fd522575a8b640b5a9679",
    },
    {
      label: "CAP-87 Native ML-DSA-65 Withdrawal 20 XLM (#1001)",
      method: "withdraw_pq",
      hash: "f3430ce0fb95b6b9aaa4553d8ecc14cc7f2c69af24f2df861aa9e6e024a89ecf",
      ledger: 6282472,
      minResourceFeeStroops: "30299",
      txByteSize: 5964,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/f3430ce0fb95b6b9aaa4553d8ecc14cc7f2c69af24f2df861aa9e6e024a89ecf",
    },
    {
      label: "Configure 2-of-3 Post-Quantum Guardians (3600s Timelock) on #1001",
      method: "set_guardians_pq",
      hash: "daa243de75de96409abfb63674b6a53bc416b3de77b195cfed6fc7a36d716726",
      ledger: 6282473,
      minResourceFeeStroops: "197625",
      txByteSize: 5496,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/daa243de75de96409abfb63674b6a53bc416b3de77b195cfed6fc7a36d716726",
    },
    {
      label: "Master ML-DSA-65 Authorizes Scoped Ed25519 Session Key",
      method: "authorize_session_pq",
      hash: "c2aef10dc193670a2f1fcf76e97d52bf30e6d422e33c570a466d1efc89922f3d",
      ledger: 6282474,
      minResourceFeeStroops: "256158",
      txByteSize: 5356,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/c2aef10dc193670a2f1fcf76e97d52bf30e6d422e33c570a466d1efc89922f3d",
    },
    {
      label: "Scoped Ed25519 Session Spend 3 XLM",
      method: "spend_session_ed25519",
      hash: "c1956d5f38a400653100cd625a7f92f9df9ce2dd9372ec299d6e81dc81782599",
      ledger: 6282475,
      minResourceFeeStroops: "24241",
      txByteSize: 1760,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/c1956d5f38a400653100cd625a7f92f9df9ce2dd9372ec299d6e81dc81782599",
    },
    {
      label: "1-TX Master ML-DSA-65 Kill Switch Revokes Compromised Ed25519 Session",
      method: "revoke_session_pq",
      hash: "5d5a717bb13b15b21fc15c2158cf09bb50e0bba78c102b551e4749dd5f5f30f9",
      ledger: 6282477,
      minResourceFeeStroops: "21746",
      txByteSize: 5180,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/5d5a717bb13b15b21fc15c2158cf09bb50e0bba78c102b551e4749dd5f5f30f9",
    },
    {
      label: "Fund PqAccount CAP-87 Smart Account with 5 XLM",
      method: "transfer",
      hash: "b5f323a8e9559febba3c6ad7820f7c7ce0301f028a4a822098e91ecc210eec73",
      ledger: 6282479,
      minResourceFeeStroops: "503591",
      txByteSize: 976,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/b5f323a8e9559febba3c6ad7820f7c7ce0301f028a4a822098e91ecc210eec73",
    },
    {
      label: "LIVE PqAccount::__check_auth (Hybrid Ed25519+ML-DSA-65) -> CAP-84 W... Deposit 5 XLM",
      method: "deposit_muxed",
      hash: "32a6dff7ca08e884e155a2b7f3d6b19e845c365802c5e511346d48a17a40606c",
      ledger: 6282480,
      minResourceFeeStroops: "30764",
      txByteSize: 6848,
      explorerUrl:
        "https://stellar.expert/explorer/testnet/tx/32a6dff7ca08e884e155a2b7f3d6b19e845c365802c5e511346d48a17a40606c",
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
