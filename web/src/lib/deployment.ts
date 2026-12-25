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
  "deployedAt": "2026-12-25T09:34:37.876Z",
  "deployerAddress": "GCWYWCVPJDHPZBUFR7PISNNV7J2AFLXABFPNWUUJRZD7SYDXT3SHTQT5",
  "xlmSacAddress": "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  "contracts": {
    "quantumMux": {
      "contractId": "CDD7HGBSGIB5YVCCYK457PF7PYKNDRNFLH4NZSRSKABTGM47QSXLKMBJ",
      "explorerUrl": "https://stellar.expert/explorer/testnet/contract/CDD7HGBSGIB5YVCCYK457PF7PYKNDRNFLH4NZSRSKABTGM47QSXLKMBJ",
      "wasmSizeBytes": 69817,
      "exportedFunctions": 64
    },
    "pqAccount": {
      "contractId": "CC2DQJJKCYO6S6AVV5F3YBYN533MXGNZBEV73PPXNX4NADJ7LVREDKOA",
      "explorerUrl": "https://stellar.expert/explorer/testnet/contract/CC2DQJJKCYO6S6AVV5F3YBYN533MXGNZBEV73PPXNX4NADJ7LVREDKOA",
      "wasmSizeBytes": 13607,
      "exportedFunctions": 8,
      "liveCheckAuthTxHash": "8e04d6ac3b1120a781908ca952b460f3a31360d8ef98b522a9ba175dfe75c940",
      "liveCheckAuthExplorerUrl": "https://stellar.expert/explorer/testnet/tx/8e04d6ac3b1120a781908ca952b460f3a31360d8ef98b522a9ba175dfe75c940",
      "state": {
        "mode": "PasskeyWithPqQDayAutoUpgrade",
        "allowContractDeploy": false,
        "frozen": false,
        "pqPkPrefixHex": "v3-ml-dsa-65-live",
        "ed25519PkHex": "passkey-secp256r1-qday-auto-lockdown"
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
    "muxedWAddress": "WDD7HGBSGIB5YVCCYK457PF7PYKNDRNFLH4NZSRSKABTGM47QSXLKAAAAAAAAABHB7OYA",
    "balanceStroops": "250000000",
    "publicDecoySecretKey": "SB4V6QDOXKO6FUC3XMJ6WWSUTEMEL4V64G56YIIPKLBGPSXOSTSGXNGZ",
    "publicDecoyPublicKey": "GD7SW3GPIJNFCNISX2BHEIHL4274PARVK6HDFIJ637DO4PE3H67C52ML",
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
    "merkleRootHex": "44d24931cdc7f4c8088e2528af001a718c499b606397b3d195548b8c387be63e",
    "expiresAt": "1800783149",
    "bytesPerRecipient": 3.23
  },
  "subAccounts": [
    {
      "subId": "1001",
      "label": "Institutional Treasury",
      "type": "managed",
      "wAddress": "WDD7HGBSGIB5YVCCYK457PF7PYKNDRNFLH4NZSRSKABTGM47QSXLKAAAAAAAAAAD5EL5O",
      "xlmBalanceStroops": "627600000",
      "pqPkPrefixHex": "ml-dsa-65-1952b"
    },
    {
      "subId": "1002",
      "label": "Market Making Desk",
      "type": "managed",
      "wAddress": "WDD7HGBSGIB5YVCCYK457PF7PYKNDRNFLH4NZSRSKABTGM47QSXLKAAAAAAAAAAD5J2OO",
      "xlmBalanceStroops": "400000000",
      "pqPkPrefixHex": "ml-dsa-65-1952b"
    },
    {
      "subId": "9999",
      "label": "Live Published-Key Honeypot",
      "type": "managed",
      "wAddress": "WDD7HGBSGIB5YVCCYK457PF7PYKNDRNFLH4NZSRSKABTGM47QSXLKAAAAAAAAABHB7OYA",
      "xlmBalanceStroops": "250000000",
      "pqPkPrefixHex": "ml-dsa-65-1952b"
    },
    {
      "subId": "17840741878853229561",
      "label": "Alice Sovereign PQ",
      "type": "self-derived-bit63",
      "wAddress": "WDD7HGBSGIB5YVCCYK457PF7PYKNDRNFLH4NZSRSKABTGM47QSXLL54XBQ3OU6237FJUG",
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
    "ledger_sequence": 6433522,
    "ledger_timestamp": "1798191415",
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
      "hash": "0b2aa6f9734ce206306eb4c1f759bec4d995e866b9c092f4def87b6174cf65ef",
      "ledger": 6433499,
      "minResourceFeeStroops": "301302",
      "txByteSize": 12152,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/0b2aa6f9734ce206306eb4c1f759bec4d995e866b9c092f4def87b6174cf65ef"
    },
    {
      "label": "Register Managed #1002 (Market Making Desk)",
      "method": "register_managed_sub",
      "hash": "3364c28f63aaf124e212411498a551a71f1c53c5287470fc9013ce2f270aa784",
      "ledger": 6433500,
      "minResourceFeeStroops": "300820",
      "txByteSize": 12144,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/3364c28f63aaf124e212411498a551a71f1c53c5287470fc9013ce2f270aa784"
    },
    {
      "label": "Register Managed #9999 (Live Published-Key Honeypot)",
      "method": "register_managed_sub",
      "hash": "178a8b49ab4c6192b0d08f97b120fa1ebf4b9c920fb27ccb0a9469c449456868",
      "ledger": 6433501,
      "minResourceFeeStroops": "301784",
      "txByteSize": 12156,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/178a8b49ab4c6192b0d08f97b120fa1ebf4b9c920fb27ccb0a9469c449456868"
    },
    {
      "label": "Permissionless Bit-63 Self Registration",
      "method": "register_self_pq",
      "hash": "37de90417074e0f7627075f7ea53b791bb68aeb8f4f0d0efc2f3fe49b0c0ea19",
      "ledger": 6433502,
      "minResourceFeeStroops": "291872",
      "txByteSize": 7664,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/37de90417074e0f7627075f7ea53b791bb68aeb8f4f0d0efc2f3fe49b0c0ea19"
    },
    {
      "label": "CAP-84 W... Deposit 150 XLM -> #1001",
      "method": "deposit_muxed",
      "hash": "eb225dcf0edb33604e8147f64370b476e404e2ad79bb79c360eaa922975c92b1",
      "ledger": 6433503,
      "minResourceFeeStroops": "165580",
      "txByteSize": 1916,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/eb225dcf0edb33604e8147f64370b476e404e2ad79bb79c360eaa922975c92b1"
    },
    {
      "label": "CAP-84 W... Deposit 25 XLM -> #9999 Honeypot",
      "method": "deposit_muxed",
      "hash": "399ddce715134baa9af8177a46172253c2e6cc5faaee72a18bbdbd864283f12c",
      "ledger": 6433504,
      "minResourceFeeStroops": "38353",
      "txByteSize": 1916,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/399ddce715134baa9af8177a46172253c2e6cc5faaee72a18bbdbd864283f12c"
    },
    {
      "label": "Fund Global NUMS Proof-of-Shor Bounty (10 XLM)",
      "method": "fund_qday_bounty",
      "hash": "3b0a9db347045a8c11b7cfc21bb88d29c4ee60e7f2a069391ccf0279db2f825c",
      "ledger": 6433505,
      "minResourceFeeStroops": "33972",
      "txByteSize": 1644,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/3b0a9db347045a8c11b7cfc21bb88d29c4ee60e7f2a069391ccf0279db2f825c"
    },
    {
      "label": "Authorize #9999 Scoped Hot Session",
      "method": "authorize_session_pq",
      "hash": "6a066d8480733e1fe5c444f60a53682547cfce2a7a8b23d8c6d518e77162bb17",
      "ledger": 6433506,
      "minResourceFeeStroops": "75549",
      "txByteSize": 5356,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/6a066d8480733e1fe5c444f60a53682547cfce2a7a8b23d8c6d518e77162bb17"
    },
    {
      "label": "Arm #9999 Published-Key Breach Honeypot",
      "method": "arm_honeypot_pq",
      "hash": "af911bfad21d718316985297a335a71bc1844db46a7f9ec25cec57e53b0f09f5",
      "ledger": 6433507,
      "minResourceFeeStroops": "55973",
      "txByteSize": 5228,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/af911bfad21d718316985297a335a71bc1844db46a7f9ec25cec57e53b0f09f5"
    },
    {
      "label": "LIVE Published-Key Honeypot Trap (Auto-Kills Hot Session)",
      "method": "trigger_honeypot_trap",
      "hash": "cee6f4b2acecadc18d50fb3217027310bd8eea0e404fc6d8fc89db3ea43c7fbc",
      "ledger": 6433508,
      "minResourceFeeStroops": "14537",
      "txByteSize": 976,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/cee6f4b2acecadc18d50fb3217027310bd8eea0e404fc6d8fc89db3ea43c7fbc"
    },
    {
      "label": "Commit 1,024-Recipient PQ Merkle Batch (1 Sig = 3.23 B/recipient)",
      "method": "commit_pq_merkle_batch",
      "hash": "753d91dda57742ffdeae75f591388c753c6d10d7e11fa24f60a737a8adcb50f7",
      "ledger": 6433512,
      "minResourceFeeStroops": "124137",
      "txByteSize": 5692,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/753d91dda57742ffdeae75f591388c753c6d10d7e11fa24f60a737a8adcb50f7"
    },
    {
      "label": "Claim Leaf #0 of 1,024-Leaf Batch (Hash-Only, 0 ML-DSA Sig)",
      "method": "claim_pq_merkle_leaf",
      "hash": "29c5da90b21456438ebc04d82c8baceddd22cab3066346794226cb88c7c1a588",
      "ledger": 6433513,
      "minResourceFeeStroops": "142955",
      "txByteSize": 1920,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/29c5da90b21456438ebc04d82c8baceddd22cab3066346794226cb88c7c1a588"
    },
    {
      "label": "Amortized Batch PQ Clearing (1 Sig -> W... Legs)",
      "method": "batch_transfer_internal_pq",
      "hash": "98f038efa530d3c81851e5b8356c48eb55dec79806712a4f973b15ec6b7742ae",
      "ledger": 6433514,
      "minResourceFeeStroops": "67081",
      "txByteSize": 6364,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/98f038efa530d3c81851e5b8356c48eb55dec79806712a4f973b15ec6b7742ae"
    },
    {
      "label": "CAP-87 Native ML-DSA-65 Withdrawal (20 XLM)",
      "method": "withdraw_pq",
      "hash": "18bb1face7dbfe5f6d7b64739b76febf336d40fafff9360239d9f462712bf0e6",
      "ledger": 6433515,
      "minResourceFeeStroops": "30414",
      "txByteSize": 5964,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/18bb1face7dbfe5f6d7b64739b76febf336d40fafff9360239d9f462712bf0e6"
    },
    {
      "label": "Configure 2-of-3 PQ Guardians (3600s Timelock)",
      "method": "set_guardians_pq",
      "hash": "b86fddd8307232eefbf9a2b13c67c974257183c96db0c4d10460970921d838cd",
      "ledger": 6433516,
      "minResourceFeeStroops": "63395",
      "txByteSize": 5496,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/b86fddd8307232eefbf9a2b13c67c974257183c96db0c4d10460970921d838cd"
    },
    {
      "label": "Authorize Scoped Ed25519 Session (Epoch 1)",
      "method": "authorize_session_pq",
      "hash": "4bc98ea330935eca9a42ada2b8b9e5f0ea57bdee5741fd8a625da737adad4c81",
      "ledger": 6433517,
      "minResourceFeeStroops": "75571",
      "txByteSize": 5356,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/4bc98ea330935eca9a42ada2b8b9e5f0ea57bdee5741fd8a625da737adad4c81"
    },
    {
      "label": "Scoped Ed25519 Session Spend (3 XLM)",
      "method": "spend_session_ed25519",
      "hash": "ae1ce1e300ea72109b0d5180d682ef686de0278d1ea7de53907ba2f7f86ccb56",
      "ledger": 6433518,
      "minResourceFeeStroops": "24372",
      "txByteSize": 1760,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/ae1ce1e300ea72109b0d5180d682ef686de0278d1ea7de53907ba2f7f86ccb56"
    },
    {
      "label": "1-TX Master ML-DSA-65 Kill Switch",
      "method": "revoke_session_pq",
      "hash": "b7b8453d07185172636701d2a89d0e3940a83ef10d6abf804e57e474a6da7562",
      "ledger": 6433519,
      "minResourceFeeStroops": "21819",
      "txByteSize": 5180,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/b7b8453d07185172636701d2a89d0e3940a83ef10d6abf804e57e474a6da7562"
    },
    {
      "label": "Fund PqAccount Smart Account (5 XLM)",
      "method": "transfer",
      "hash": "f7756cedeea0df49756985c79f7d45b53250769e2e451d905f532326434ef15b",
      "ledger": 6433520,
      "minResourceFeeStroops": "11085",
      "txByteSize": 976,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/f7756cedeea0df49756985c79f7d45b53250769e2e451d905f532326434ef15b"
    },
    {
      "label": "LIVE PqAccount::__check_auth (Hybrid Ed25519+ML-DSA-65 -> W...)",
      "method": "deposit_muxed",
      "hash": "8e04d6ac3b1120a781908ca952b460f3a31360d8ef98b522a9ba175dfe75c940",
      "ledger": 6433521,
      "minResourceFeeStroops": "30851",
      "txByteSize": 6888,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/8e04d6ac3b1120a781908ca952b460f3a31360d8ef98b522a9ba175dfe75c940"
    },
    {
      "label": "v3.0 Bind QuantumMux NUMS Q-Day Canary + secp256r1 Passkey Auto-Lockdown to PqAccount",
      "method": "bind_qday_canary",
      "hash": "83d81d80f50e131da8d1fa11f915c6417438d87bb918e18bdb446adf33e0c782",
      "ledger": 6433522,
      "minResourceFeeStroops": "40314",
      "txByteSize": 5676,
      "explorerUrl": "https://stellar.expert/explorer/testnet/tx/83d81d80f50e131da8d1fa11f915c6417438d87bb918e18bdb446adf33e0c782"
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
