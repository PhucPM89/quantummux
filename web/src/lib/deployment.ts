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
  "version": "3.0.0",
  "network": "Stellar Testnet (Protocol 30)",
  "rpcUrl": "https://soroban-testnet.stellar.org",
  "networkPassphrase": "Test SDF Network ; September 2015",
  "deployedAt": "2026-12-24T09:03:03.004Z",
  "deployerAddress": "GCWYWCVPJDHPZBUFR7PISNNV7J2AFLXABFPNWUUJRZD7SYDXT3SHTQT5",
  "xlmSacAddress": "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  "contracts": {
    "quantumMux": {
      "contractId": "CD2C566I3FOSMCANZFL2O6HOXNGC3NOYK72SIPOIWCPJYEEDL6HHHFW7",
      "explorerUrl": "https://stellar.expert/explorer/testnet/contract/CD2C566I3FOSMCANZFL2O6HOXNGC3NOYK72SIPOIWCPJYEEDL6HHHFW7",
      "wasmSizeBytes": 69592,
      "exportedFunctions": 63
    },
    "pqAccount": {
      "contractId": "CCYVMX2UHZEJ7XJLTR57VBXL3MKVBFUV3DUYX7CCRFIFG3T7RRFPRGSE",
      "explorerUrl": "https://stellar.expert/explorer/testnet/contract/CCYVMX2UHZEJ7XJLTR57VBXL3MKVBFUV3DUYX7CCRFIFG3T7RRFPRGSE",
      "wasmSizeBytes": 10362,
      "exportedFunctions": 6,
      "liveCheckAuthTxHash": "f255f72dd874b364739f5b5592bec26023b10e29fdef79cc2b05e1a3ca1e4242",
      "liveCheckAuthExplorerUrl": "https://stellar.expert/explorer/testnet/tx/f255f72dd874b364739f5b5592bec26023b10e29fdef79cc2b05e1a3ca1e4242",
      "state": {
        "mode": "HybridEd25519AndPq",
        "allowContractDeploy": false,
        "frozen": false,
        "pqPkPrefixHex": "v3-ml-dsa-65-live",
        "ed25519PkHex": "hybrid-ed25519-live"
      }
    }
  },
  "numsCanary": {
    "seed": "QuantumMux:NUMS:ProofOfShorCanary:StellarProtocol30:v1",
    "counter": 3,
    "pkHex": "7a79bb56de54baf4ccae3e341cb6b65bb440722d7f2359592d82bc42ad8d6a75",
    "stellarAddress": "GB5HTO2W3ZKLV5GMVY7DIHFWWZN3IQDSFV7SGWKZFWBLYQVNRVVHKLHR",
    "bountyStroops": "100000000"
  },
  "liveHoneypot": {
    "subId": "9999",
    "muxedWAddress": "WD2C566I3FOSMCANZFL2O6HOXNGC3NOYK72SIPOIWCPJYEEDL6HHGAAAAAAAAABHB6YSS",
    "balanceStroops": "250000000",
    "publicDecoySecretKey": "SDDR4JNJYBJ4O5QEXAFCVW2UQVU3JJ4TCWV2MUNKR4KQDUQ5PVPOM76A",
    "publicDecoyPublicKey": "GAMQINZJI534MKS4XM3VZNKASIY72R3HIZJSOMXYMENVJYPEGQZYKXSW",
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
    "merkleRootHex": "e61321c12729f3a63f545dd65720e549f0461e8844825125d2a0ee5a5a587c1e",
    "expiresAt": "1800694851",
    "bytesPerRecipient": 3.23
  },
  "subAccounts": [
    {
      "subId": "1001",
      "label": "Institutional Treasury",
      "type": "managed",
      "wAddress": "WD2C566I3FOSMCANZFL2O6HOXNGC3NOYK72SIPOIWCPJYEEDL6HHGAAAAAAAAAAD5F5X4",
      "xlmBalanceStroops": "627600000",
      "pqPkPrefixHex": "ml-dsa-65-1952b"
    },
    {
      "subId": "1002",
      "label": "Market Making Desk",
      "type": "managed",
      "wAddress": "WD2C566I3FOSMCANZFL2O6HOXNGC3NOYK72SIPOIWCPJYEEDL6HHGAAAAAAAAAAD5IME4",
      "xlmBalanceStroops": "400000000",
      "pqPkPrefixHex": "ml-dsa-65-1952b"
    },
    {
      "subId": "9999",
      "label": "Live Published-Key Honeypot",
      "type": "managed",
      "wAddress": "WD2C566I3FOSMCANZFL2O6HOXNGC3NOYK72SIPOIWCPJYEEDL6HHGAAAAAAAAABHB6YSS",
      "xlmBalanceStroops": "250000000",
      "pqPkPrefixHex": "ml-dsa-65-1952b"
    },
    {
      "subId": "16466942205028775743",
      "label": "Alice Sovereign PQ",
      "type": "self-derived-bit63",
      "wAddress": "WD2C566I3FOSMCANZFL2O6HOXNGC3NOYK72SIPOIWCPJYEEDL6HHHZEGKSYJXIFXH6LE6",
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
    "ledger_sequence": 6415863,
    "ledger_timestamp": "1798103014",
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
    "total_pq_verifications": "14",
    "total_session_spends": "1"
  },
  "transactions": [
    {
      "label": "Register Managed #1001 (Institutional Treasury)",
      "method": "register_managed_sub",
      "hash": "e0801383ab604f502956d1f2706100c01fe08ed4c51fa72da8f2e91e096d24f7",
      "ledger": 6415840,
      "minResourceFeeStroops": "301301",
      "txByteSize": 12152,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/e0801383ab604f502956d1f2706100c01fe08ed4c51fa72da8f2e91e096d24f7"
    },
    {
      "label": "Register Managed #1002 (Market Making Desk)",
      "method": "register_managed_sub",
      "hash": "194d017d1f421221539a560b05b72f94a9500db7ddaa1caab823591721a86a57",
      "ledger": 6415842,
      "minResourceFeeStroops": "300820",
      "txByteSize": 12144,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/194d017d1f421221539a560b05b72f94a9500db7ddaa1caab823591721a86a57"
    },
    {
      "label": "Register Managed #9999 (Live Published-Key Honeypot)",
      "method": "register_managed_sub",
      "hash": "76c1c3de75901063ead51c77b2e4eab47f574a26f8250adb2a86203911bd56c6",
      "ledger": 6415844,
      "minResourceFeeStroops": "301783",
      "txByteSize": 12156,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/76c1c3de75901063ead51c77b2e4eab47f574a26f8250adb2a86203911bd56c6"
    },
    {
      "label": "Permissionless Bit-63 Self Registration",
      "method": "register_self_pq",
      "hash": "cdff8397dbcc879a786a1e046bf0079ae41465558ae8764ccd22c9e5c55dc39d",
      "ledger": 6415845,
      "minResourceFeeStroops": "291872",
      "txByteSize": 7664,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/cdff8397dbcc879a786a1e046bf0079ae41465558ae8764ccd22c9e5c55dc39d"
    },
    {
      "label": "CAP-84 W... Deposit 150 XLM -> #1001",
      "method": "deposit_muxed",
      "hash": "e6a2d8b7c4abe45f4f6dc3d43e75e14a4cbd14d5df3edeca5f2e6172b42f245f",
      "ledger": 6415846,
      "minResourceFeeStroops": "165580",
      "txByteSize": 1916,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/e6a2d8b7c4abe45f4f6dc3d43e75e14a4cbd14d5df3edeca5f2e6172b42f245f"
    },
    {
      "label": "CAP-84 W... Deposit 25 XLM -> #9999 Honeypot",
      "method": "deposit_muxed",
      "hash": "51e2a45983a72900a8ed86849278f6df75b0323dd979f129e5b61a801d2ca151",
      "ledger": 6415847,
      "minResourceFeeStroops": "38355",
      "txByteSize": 1916,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/51e2a45983a72900a8ed86849278f6df75b0323dd979f129e5b61a801d2ca151"
    },
    {
      "label": "Fund Global NUMS Proof-of-Shor Bounty (10 XLM)",
      "method": "fund_qday_bounty",
      "hash": "0ef55a55ea784d6b89ea9a9eecd0390a7c804e3010cb8dea622ec82ab4996e13",
      "ledger": 6415848,
      "minResourceFeeStroops": "33972",
      "txByteSize": 1644,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/0ef55a55ea784d6b89ea9a9eecd0390a7c804e3010cb8dea622ec82ab4996e13"
    },
    {
      "label": "Authorize #9999 Scoped Hot Session",
      "method": "authorize_session_pq",
      "hash": "a958accf82f4dd529603a9c9c455f58099b19a09adb8030bbd37feb127d3365d",
      "ledger": 6415849,
      "minResourceFeeStroops": "75548",
      "txByteSize": 5356,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/a958accf82f4dd529603a9c9c455f58099b19a09adb8030bbd37feb127d3365d"
    },
    {
      "label": "Arm #9999 Published-Key Breach Honeypot",
      "method": "arm_honeypot_pq",
      "hash": "d608531d6fdee5463c54dbeaee5980859ef3f50f1cb98d9dfc9db87fd53e94a0",
      "ledger": 6415850,
      "minResourceFeeStroops": "55973",
      "txByteSize": 5228,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/d608531d6fdee5463c54dbeaee5980859ef3f50f1cb98d9dfc9db87fd53e94a0"
    },
    {
      "label": "LIVE Published-Key Honeypot Trap (Auto-Kills Hot Session)",
      "method": "trigger_honeypot_trap",
      "hash": "29188888443ca40d238d89e3633c62c309c34211eb65535e20bf7151423f9782",
      "ledger": 6415851,
      "minResourceFeeStroops": "14536",
      "txByteSize": 976,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/29188888443ca40d238d89e3633c62c309c34211eb65535e20bf7151423f9782"
    },
    {
      "label": "Commit 1,024-Recipient PQ Merkle Batch (1 Sig = 3.23 B/recipient)",
      "method": "commit_pq_merkle_batch",
      "hash": "03e61173a99a761477c3eaca527fdd50b4fdec4c4a19d0f7869770a02c2fd0b3",
      "ledger": 6415854,
      "minResourceFeeStroops": "124137",
      "txByteSize": 5692,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/03e61173a99a761477c3eaca527fdd50b4fdec4c4a19d0f7869770a02c2fd0b3"
    },
    {
      "label": "Claim Leaf #0 of 1,024-Leaf Batch (Hash-Only, 0 ML-DSA Sig)",
      "method": "claim_pq_merkle_leaf",
      "hash": "43b15f0584f6a9516719ee2f75fe0dc82f0c8cec74373aa5351808918931f6a8",
      "ledger": 6415855,
      "minResourceFeeStroops": "142957",
      "txByteSize": 1920,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/43b15f0584f6a9516719ee2f75fe0dc82f0c8cec74373aa5351808918931f6a8"
    },
    {
      "label": "Amortized Batch PQ Clearing (1 Sig -> W... Legs)",
      "method": "batch_transfer_internal_pq",
      "hash": "fed9f0e5795b0f154999d5b8b973e5b71112ee1abc9ed4dc81ae9e36f897c8c8",
      "ledger": 6415856,
      "minResourceFeeStroops": "67080",
      "txByteSize": 6364,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/fed9f0e5795b0f154999d5b8b973e5b71112ee1abc9ed4dc81ae9e36f897c8c8"
    },
    {
      "label": "CAP-87 Native ML-DSA-65 Withdrawal (20 XLM)",
      "method": "withdraw_pq",
      "hash": "7e1b0e398658275c44c98f933d073947e82151598af23165c96ee22f6f38fa52",
      "ledger": 6415857,
      "minResourceFeeStroops": "30414",
      "txByteSize": 5964,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/7e1b0e398658275c44c98f933d073947e82151598af23165c96ee22f6f38fa52"
    },
    {
      "label": "Configure 2-of-3 PQ Guardians (3600s Timelock)",
      "method": "set_guardians_pq",
      "hash": "4d411b69e47de5d235631510e6ebd423a73cf2de1942e1b6ffb8f8ebaac395f2",
      "ledger": 6415858,
      "minResourceFeeStroops": "63394",
      "txByteSize": 5496,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/4d411b69e47de5d235631510e6ebd423a73cf2de1942e1b6ffb8f8ebaac395f2"
    },
    {
      "label": "Authorize Scoped Ed25519 Session (Epoch 1)",
      "method": "authorize_session_pq",
      "hash": "7d2e7132de5158745dbca652f8ebebb868067e7d8e7d8207c24d016cc3f1ea47",
      "ledger": 6415859,
      "minResourceFeeStroops": "75570",
      "txByteSize": 5356,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/7d2e7132de5158745dbca652f8ebebb868067e7d8e7d8207c24d016cc3f1ea47"
    },
    {
      "label": "Scoped Ed25519 Session Spend (3 XLM)",
      "method": "spend_session_ed25519",
      "hash": "0460718b3e2765f28ee6e3a757f7347134c4542cae6e4967cd53b1f2153e4506",
      "ledger": 6415860,
      "minResourceFeeStroops": "24373",
      "txByteSize": 1760,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/0460718b3e2765f28ee6e3a757f7347134c4542cae6e4967cd53b1f2153e4506"
    },
    {
      "label": "1-TX Master ML-DSA-65 Kill Switch",
      "method": "revoke_session_pq",
      "hash": "7479211bb1a2ea5c49ae1f60fd7d7066e4cd2c2fe58aefb225ad2ceb0b140e57",
      "ledger": 6415861,
      "minResourceFeeStroops": "21819",
      "txByteSize": 5180,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/7479211bb1a2ea5c49ae1f60fd7d7066e4cd2c2fe58aefb225ad2ceb0b140e57"
    },
    {
      "label": "Fund PqAccount Smart Account (5 XLM)",
      "method": "transfer",
      "hash": "21f6d8d288cf144901655f5911bcf3f29f18d1b534e29be8bd3df6fd89355e0a",
      "ledger": 6415862,
      "minResourceFeeStroops": "11085",
      "txByteSize": 976,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/21f6d8d288cf144901655f5911bcf3f29f18d1b534e29be8bd3df6fd89355e0a"
    },
    {
      "label": "LIVE PqAccount::__check_auth (Hybrid Ed25519+ML-DSA-65 -> W...)",
      "method": "deposit_muxed",
      "hash": "f255f72dd874b364739f5b5592bec26023b10e29fdef79cc2b05e1a3ca1e4242",
      "ledger": 6415863,
      "minResourceFeeStroops": "30773",
      "txByteSize": 6848,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/f255f72dd874b364739f5b5592bec26023b10e29fdef79cc2b05e1a3ca1e4242"
    }
  ],
  "breachProofs": [
    {
      "label": "Forged Proof-of-Shor vs NUMS Canary",
      "method": "prove_ed25519_broken",
      "blocked": true,
      "rpcError": "HostError: Error(Crypto, InvalidInput)"
    },
    {
      "label": "Double-Claim Replay on Merkle Leaf #0",
      "method": "claim_pq_merkle_leaf",
      "blocked": true,
      "rpcError": "HostError: Error(Contract, #38)"
    },
    {
      "label": "Revoked Ed25519 Session Replay",
      "method": "spend_session_ed25519",
      "blocked": true,
      "rpcError": "HostError: Error(Contract, #21)"
    },
    {
      "label": "Tampered ML-DSA-65 Signature",
      "method": "withdraw_pq",
      "blocked": true,
      "rpcError": "HostError: Error(Crypto, InvalidInput)"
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
