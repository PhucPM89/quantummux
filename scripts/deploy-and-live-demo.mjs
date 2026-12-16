import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import {
  Address,
  Contract,
  Keypair,
  Networks,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  xdr,
  rpc,
} from "@stellar/stellar-sdk";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const RPC_URL = "https://soroban-testnet.stellar.org";
const NETWORK_PASSPHRASE = Networks.TESTNET;
const XLM_SAC = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
const FIPS204_CONTEXT = new TextEncoder().encode("QuantumMux:v1");
const STELLAR_BIN = "C:\\Users\\minhp\\tools\\stellar-cli\\stellar.exe";

const server = new rpc.Server(RPC_URL);

function getDeployerSecret() {
  const secret = execFileSync(STELLAR_BIN, ["keys", "secret", "qmux-deployer"], {
    encoding: "utf8",
  }).trim();
  return secret;
}

function encodeWAddress(contractId, subId) {
  const rawContract = StrKey.decodeContract(contractId);
  const idBuf = Buffer.alloc(8);
  idBuf.writeBigUInt64BE(BigInt(subId));
  return StrKey.encodeMuxedContract(Buffer.concat([rawContract, idBuf]));
}

function signMlDsa65(msgBytes, secretKey) {
  return ml_dsa65.sign(new Uint8Array(msgBytes), secretKey, {
    context: FIPS204_CONTEXT,
  });
}

function signEd25519(msgBytes, keypair) {
  return keypair.sign(Buffer.from(msgBytes));
}

function bytesScVal(u8) {
  return xdr.ScVal.scvBytes(Buffer.from(u8));
}

function u64ScVal(n) {
  return nativeToScVal(BigInt(n), { type: "u64" });
}

function i128ScVal(n) {
  return nativeToScVal(BigInt(n), { type: "i128" });
}

function strScVal(s) {
  return nativeToScVal(s, { type: "string" });
}

function addrScVal(s) {
  return Address.fromString(s).toScVal();
}

async function simulateRead(sourceKeypair, contractId, method, args) {
  const account = await server.getAccount(sourceKeypair.publicKey());
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(account, {
    fee: "100000",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(`Simulation error in ${method}: ${sim.error}`);
  }
  return {
    retval: scValToNative(sim.result.retval),
    rawRetval: sim.result.retval,
    minResourceFee: sim.minResourceFee,
    cost: sim.cost ?? null,
    sim,
  };
}

async function invokeAndConfirm(sourceKeypair, contractId, method, args, label) {
  const account = await server.getAccount(sourceKeypair.publicKey());
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(account, {
    fee: "1000000",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(120)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(`Simulation failed for ${label} (${method}): ${sim.error}`);
  }

  const prepared = rpc.assembleTransaction(tx, sim).build();
  prepared.sign(sourceKeypair);

  const sendResp = await server.sendTransaction(prepared);
  if (sendResp.status === "ERROR") {
    throw new Error(`sendTransaction ERROR for ${label}: ${JSON.stringify(sendResp.errorResult)}`);
  }

  let result;
  for (let i = 0; i < 40; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    result = await server.getTransaction(sendResp.hash);
    if (result.status !== "NOT_FOUND") break;
  }
  if (!result || result.status !== "SUCCESS") {
    throw new Error(`Transaction failed for ${label} (${sendResp.hash}): ${result?.status}`);
  }

  const retval = result.returnValue ? scValToNative(result.returnValue) : null;
  const info = {
    label,
    method,
    hash: sendResp.hash,
    ledger: result.ledger,
    minResourceFeeStroops: sim.minResourceFee,
    txByteSize: prepared.toXDR().length,
    explorerUrl: `https://stellar.expert/explorer/testnet/tx/${sendResp.hash}`,
  };
  console.log(`✅ [${label}] ${method} -> ${sendResp.hash} (ledger ${result.ledger}, minResourceFee=${sim.minResourceFee} stroops)`);
  return { info, retval, result, sim };
}

async function expectSimFailure(sourceKeypair, contractId, method, args, label) {
  const account = await server.getAccount(sourceKeypair.publicKey());
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(account, {
    fee: "1000000",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationError(sim)) {
    throw new Error(`Expected failure for ${label}, but simulation succeeded!`);
  }
  console.log(`🛡️ [${label}] REJECTED ON LIVE TESTNET RPC: ${sim.error.slice(0, 180)}`);
  return { label, method, blocked: true, rpcError: sim.error.slice(0, 260) };
}

function deployContractCli(wasmRelPath, constructorArgs) {
  const wasmPath = path.join(ROOT, wasmRelPath);
  const cliArgs = [
    "contract",
    "deploy",
    "--wasm",
    wasmPath,
    "--source-account",
    "qmux-deployer",
    "--network",
    "testnet",
    "--",
    ...constructorArgs,
  ];
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const out = execFileSync(STELLAR_BIN, cliArgs, {
        cwd: ROOT,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
      });
      const lines = out
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const cid = lines.reverse().find((l) => /^C[A-Z2-7]{55}$/.test(l));
      if (!cid) {
        throw new Error(`Failed to parse contract ID from deploy output:\n${out}`);
      }
      return cid;
    } catch (e) {
      lastErr = e;
      console.warn(`⚠️ deploy attempt ${attempt} failed, retrying...`);
    }
  }
  throw lastErr;
}

async function main() {
  console.log("🚀 QuantumMux — Stellar Protocol 30 (CAP-84 + CAP-87) Live Testnet Deployment & E2E Proof");
  const deployerSecret = getDeployerSecret();
  const deployer = Keypair.fromSecret(deployerSecret);
  console.log("Deployer:", deployer.publicKey());

  // 1. Generate real NIST FIPS-204 ML-DSA-65 keypairs + Ed25519 session keypair
  const adminPq = ml_dsa65.keygen();
  const treasuryPq = ml_dsa65.keygen();
  const deskPq = ml_dsa65.keygen();
  const sovereignPq = ml_dsa65.keygen();
  const accountMasterPq = ml_dsa65.keygen();

  const sessionEdKp = Keypair.random();
  const sessionEdPk = sessionEdKp.rawPublicKey();

  const accountEdKp = Keypair.random();
  const accountEdPk = accountEdKp.rawPublicKey();

  console.log(
    `Generated 5 real NIST FIPS-204 ML-DSA-65 keypairs (pk=${adminPq.publicKey.length}B, sk=${adminPq.secretKey.length}B) + 2 Ed25519 keys`
  );

  // 2. Deploy quantum_mux.wasm & pq_account.wasm to Stellar Testnet
  console.log("\n📦 Deploying quantum_mux.wasm to Stellar Testnet...");
  const quantumMuxId = deployContractCli("target/wasm32v1-none/release/quantum_mux.wasm", [
    "--admin_pq_pk",
    Buffer.from(adminPq.publicKey).toString("hex"),
  ]);
  console.log("✅ QuantumMux Contract ID:", quantumMuxId);

  console.log("\n📦 Deploying pq_account.wasm to Stellar Testnet...");
  const pqAccountId = deployContractCli("target/wasm32v1-none/release/pq_account.wasm", [
    "--mode",
    "1",
    "--pq_pk",
    Buffer.from(accountMasterPq.publicKey).toString("hex"),
    "--ed25519_pk",
    JSON.stringify(Buffer.from(accountEdPk).toString("hex")),
  ]);
  console.log("✅ PqAccount Contract ID:", pqAccountId);

  const nowSec = Math.floor(Date.now() / 1000);
  const deadline = nowSec + 3600;
  const sessionExpiry = nowSec + 86400;

  const txs = [];
  const breachChecks = [];

  // 3. Register Managed Sub-Account #1001 ("Institutional Treasury")
  const sub1001Label = "Institutional Treasury";
  const pop1001 = await simulateRead(deployer, quantumMuxId, "preview_register_self_msg", [
    u64ScVal(1001),
    strScVal(sub1001Label),
    bytesScVal(treasuryPq.publicKey),
  ]);
  const adm1001 = await simulateRead(deployer, quantumMuxId, "preview_register_managed_msg", [
    u64ScVal(1001),
    bytesScVal(treasuryPq.publicKey),
    u64ScVal(0),
    u64ScVal(deadline),
  ]);
  const tx1 = await invokeAndConfirm(
    deployer,
    quantumMuxId,
    "register_managed_sub",
    [
      u64ScVal(1001),
      strScVal(sub1001Label),
      bytesScVal(treasuryPq.publicKey),
      bytesScVal(signMlDsa65(pop1001.retval, treasuryPq.secretKey)),
      u64ScVal(0),
      u64ScVal(deadline),
      bytesScVal(signMlDsa65(adm1001.retval, adminPq.secretKey)),
    ],
    "Register Managed Sub-Account #1001 (Dual ML-DSA-65)"
  );
  txs.push(tx1.info);

  // 4. Register Managed Sub-Account #1002 ("Market Desk")
  const sub1002Label = "Market Desk";
  const pop1002 = await simulateRead(deployer, quantumMuxId, "preview_register_self_msg", [
    u64ScVal(1002),
    strScVal(sub1002Label),
    bytesScVal(deskPq.publicKey),
  ]);
  const adm1002 = await simulateRead(deployer, quantumMuxId, "preview_register_managed_msg", [
    u64ScVal(1002),
    bytesScVal(deskPq.publicKey),
    u64ScVal(1),
    u64ScVal(deadline),
  ]);
  const tx2 = await invokeAndConfirm(
    deployer,
    quantumMuxId,
    "register_managed_sub",
    [
      u64ScVal(1002),
      strScVal(sub1002Label),
      bytesScVal(deskPq.publicKey),
      bytesScVal(signMlDsa65(pop1002.retval, deskPq.secretKey)),
      u64ScVal(1),
      u64ScVal(deadline),
      bytesScVal(signMlDsa65(adm1002.retval, adminPq.secretKey)),
    ],
    "Register Managed Sub-Account #1002 (Dual ML-DSA-65)"
  );
  txs.push(tx2.info);

  // 5. Permissionless Self-Derived PQ Sub-Account (bit-63 namespace)
  const derivedSubIdRes = await simulateRead(deployer, quantumMuxId, "derive_sub_id", [
    bytesScVal(sovereignPq.publicKey),
  ]);
  const derivedSubId = BigInt(derivedSubIdRes.retval);
  const sovLabel = "Alice Sovereign PQ";
  const popSov = await simulateRead(deployer, quantumMuxId, "preview_register_self_msg", [
    u64ScVal(derivedSubId),
    strScVal(sovLabel),
    bytesScVal(sovereignPq.publicKey),
  ]);
  const tx3 = await invokeAndConfirm(
    deployer,
    quantumMuxId,
    "register_self_pq",
    [
      strScVal(sovLabel),
      bytesScVal(sovereignPq.publicKey),
      bytesScVal(signMlDsa65(popSov.retval, sovereignPq.secretKey)),
    ],
    "Permissionless Self-Derived PQ Sub-Account (Bit-63 Namespace)"
  );
  txs.push(tx3.info);

  const w1001 = encodeWAddress(quantumMuxId, 1001n);
  const w1002 = encodeWAddress(quantumMuxId, 1002n);
  const wSov = encodeWAddress(quantumMuxId, derivedSubId);
  console.log("\n🌐 Live CAP-84 W... Muxed Contract Addresses:");
  console.log("  #1001 Treasury :", w1001);
  console.log("  #1002 Desk     :", w1002);
  console.log("  Sovereign PQ   :", wSov, `(sub_id=${derivedSubId.toString()})`);

  // 6. CAP-84 W... Deposit of 150 XLM into #1001
  const tx4 = await invokeAndConfirm(
    deployer,
    quantumMuxId,
    "deposit_muxed",
    [
      addrScVal(deployer.publicKey()),
      addrScVal(w1001),
      addrScVal(XLM_SAC),
      i128ScVal(1_500_000_000n),
    ],
    "CAP-84 W... Deposit 150 XLM into #1001"
  );
  txs.push(tx4.info);

  // 7. Zero-Rent Internal PQ Clearing: 40 XLM (#1001 -> #1002)
  const intMsg = await simulateRead(deployer, quantumMuxId, "preview_internal_msg", [
    u64ScVal(1001),
    u64ScVal(1002),
    addrScVal(XLM_SAC),
    i128ScVal(400_000_000n),
    u64ScVal(0),
    u64ScVal(deadline),
  ]);
  const tx5 = await invokeAndConfirm(
    deployer,
    quantumMuxId,
    "transfer_internal_pq",
    [
      u64ScVal(1001),
      addrScVal(w1002),
      addrScVal(XLM_SAC),
      i128ScVal(400_000_000n),
      u64ScVal(0),
      u64ScVal(deadline),
      bytesScVal(signMlDsa65(intMsg.retval, treasuryPq.secretKey)),
    ],
    "Zero-Rent Internal PQ Clearing 40 XLM (#1001 -> #1002)"
  );
  txs.push(tx5.info);

  // 8. CAP-87 Native ML-DSA-65 Withdrawal: 20 XLM (#1001 -> Deployer)
  const wdMsg = await simulateRead(deployer, quantumMuxId, "preview_withdraw_message", [
    u64ScVal(1001),
    addrScVal(XLM_SAC),
    addrScVal(deployer.publicKey()),
    i128ScVal(200_000_000n),
    u64ScVal(1),
    u64ScVal(deadline),
  ]);
  const tx6 = await invokeAndConfirm(
    deployer,
    quantumMuxId,
    "withdraw_pq",
    [
      u64ScVal(1001),
      addrScVal(XLM_SAC),
      addrScVal(deployer.publicKey()),
      i128ScVal(200_000_000n),
      u64ScVal(1),
      u64ScVal(deadline),
      bytesScVal(signMlDsa65(wdMsg.retval, treasuryPq.secretKey)),
    ],
    "CAP-87 Native ML-DSA-65 Withdrawal 20 XLM (#1001)"
  );
  txs.push(tx6.info);

  // 9. Master ML-DSA-65 Authorizes Scoped Ed25519 Session Key (5 XLM/tx, 8 XLM total)
  const authSessMsg = await simulateRead(deployer, quantumMuxId, "preview_auth_session_msg", [
    u64ScVal(1001),
    bytesScVal(sessionEdPk),
    addrScVal(XLM_SAC),
    i128ScVal(50_000_000n),
    i128ScVal(80_000_000n),
    u64ScVal(sessionExpiry),
    u64ScVal(2),
    u64ScVal(deadline),
  ]);
  const tx7 = await invokeAndConfirm(
    deployer,
    quantumMuxId,
    "authorize_session_pq",
    [
      u64ScVal(1001),
      bytesScVal(sessionEdPk),
      addrScVal(XLM_SAC),
      i128ScVal(50_000_000n),
      i128ScVal(80_000_000n),
      u64ScVal(sessionExpiry),
      u64ScVal(2),
      u64ScVal(deadline),
      bytesScVal(signMlDsa65(authSessMsg.retval, treasuryPq.secretKey)),
    ],
    "Master ML-DSA-65 Authorizes Scoped Ed25519 Session Key"
  );
  txs.push(tx7.info);

  // 10. Operational Ed25519 Session Spend: 3 XLM
  const spendMsg = await simulateRead(deployer, quantumMuxId, "preview_session_spend_msg", [
    u64ScVal(1001),
    addrScVal(XLM_SAC),
    addrScVal(deployer.publicKey()),
    i128ScVal(30_000_000n),
    u64ScVal(0),
    u64ScVal(deadline),
  ]);
  const tx8 = await invokeAndConfirm(
    deployer,
    quantumMuxId,
    "spend_session_ed25519",
    [
      u64ScVal(1001),
      addrScVal(XLM_SAC),
      addrScVal(deployer.publicKey()),
      i128ScVal(30_000_000n),
      u64ScVal(0),
      u64ScVal(deadline),
      bytesScVal(signEd25519(spendMsg.retval, sessionEdKp)),
    ],
    "Scoped Ed25519 Session Spend 3 XLM"
  );
  txs.push(tx8.info);

  // 11. LIVE QUANTUM BREACH PROOFS AGAINST LIVE TESTNET RPC
  console.log("\n⚔️ Running Live Quantum Breach Simulations against Stellar Testnet Protocol 30...");
  const drainMsg = await simulateRead(deployer, quantumMuxId, "preview_session_spend_msg", [
    u64ScVal(1001),
    addrScVal(XLM_SAC),
    addrScVal(deployer.publicKey()),
    i128ScVal(500_000_000n),
    u64ScVal(1),
    u64ScVal(deadline),
  ]);
  breachChecks.push(
    await expectSimFailure(
      deployer,
      quantumMuxId,
      "spend_session_ed25519",
      [
        u64ScVal(1001),
        addrScVal(XLM_SAC),
        addrScVal(deployer.publicKey()),
        i128ScVal(500_000_000n),
        u64ScVal(1),
        u64ScVal(deadline),
        bytesScVal(signEd25519(drainMsg.retval, sessionEdKp)),
      ],
      "Quantum Breach #1: Stolen Ed25519 tries 50 XLM drain (exceeds 5 XLM cap)"
    )
  );

  const forgedWdMsg = await simulateRead(deployer, quantumMuxId, "preview_withdraw_message", [
    u64ScVal(1001),
    addrScVal(XLM_SAC),
    addrScVal(deployer.publicKey()),
    i128ScVal(500_000_000n),
    u64ScVal(3),
    u64ScVal(deadline),
  ]);
  const badPqSig = new Uint8Array(signMlDsa65(forgedWdMsg.retval, treasuryPq.secretKey));
  badPqSig[100] ^= 0x01; // Flip 1 bit in 3,309-byte ML-DSA-65 signature
  breachChecks.push(
    await expectSimFailure(
      deployer,
      quantumMuxId,
      "withdraw_pq",
      [
        u64ScVal(1001),
        addrScVal(XLM_SAC),
        addrScVal(deployer.publicKey()),
        i128ScVal(500_000_000n),
        u64ScVal(3),
        u64ScVal(deadline),
        bytesScVal(badPqSig),
      ],
      "Quantum Breach #2: 1-bit Tampered ML-DSA-65 Sig panics inside Protocol 30 CAP-87 Host"
    )
  );

  // 12. 1-TX Master ML-DSA-65 Kill Switch revokes compromised Ed25519 Session Key
  const revMsg = await simulateRead(deployer, quantumMuxId, "preview_revoke_session_msg", [
    u64ScVal(1001),
    u64ScVal(3),
    u64ScVal(deadline),
  ]);
  const tx9 = await invokeAndConfirm(
    deployer,
    quantumMuxId,
    "revoke_session_pq",
    [
      u64ScVal(1001),
      u64ScVal(3),
      u64ScVal(deadline),
      bytesScVal(signMlDsa65(revMsg.retval, treasuryPq.secretKey)),
    ],
    "1-TX Master ML-DSA-65 Kill Switch Revokes Compromised Ed25519 Session"
  );
  txs.push(tx9.info);

  const dustMsg = await simulateRead(deployer, quantumMuxId, "preview_session_spend_msg", [
    u64ScVal(1001),
    addrScVal(XLM_SAC),
    addrScVal(deployer.publicKey()),
    i128ScVal(1n),
    u64ScVal(1),
    u64ScVal(deadline),
  ]);
  breachChecks.push(
    await expectSimFailure(
      deployer,
      quantumMuxId,
      "spend_session_ed25519",
      [
        u64ScVal(1001),
        addrScVal(XLM_SAC),
        addrScVal(deployer.publicKey()),
        i128ScVal(1n),
        u64ScVal(1),
        u64ScVal(deadline),
        bytesScVal(signEd25519(dustMsg.retval, sessionEdKp)),
      ],
      "Quantum Breach #3: Post-Kill-Switch 1-stroop spend with stolen Ed25519 REJECTED"
    )
  );

  // 13. Live On-Chain Solvency & Vault Stats Audit
  const solvencyRes = await simulateRead(deployer, quantumMuxId, "audit_solvency", [addrScVal(XLM_SAC)]);
  const statsRes = await simulateRead(deployer, quantumMuxId, "get_vault_stats", []);
  const bal1001Res = await simulateRead(deployer, quantumMuxId, "get_sub_balance", [
    u64ScVal(1001),
    addrScVal(XLM_SAC),
  ]);
  const bal1002Res = await simulateRead(deployer, quantumMuxId, "get_sub_balance", [
    u64ScVal(1002),
    addrScVal(XLM_SAC),
  ]);
  const pqAcctStateRes = await simulateRead(deployer, pqAccountId, "get_state", []);

  const toJsonSafe = (obj) =>
    JSON.parse(JSON.stringify(obj, (_, v) => (typeof v === "bigint" ? v.toString() : v)));

  const deploymentManifest = {
    network: "Stellar Testnet (Protocol 30)",
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    deployedAt: new Date().toISOString(),
    deployerAddress: deployer.publicKey(),
    xlmSacAddress: XLM_SAC,
    contracts: {
      quantumMux: {
        contractId: quantumMuxId,
        explorerUrl: `https://stellar.expert/explorer/testnet/contract/${quantumMuxId}`,
        wasmSizeBytes: fs.statSync(path.join(ROOT, "target/wasm32v1-none/release/quantum_mux.wasm")).size,
      },
      pqAccount: {
        contractId: pqAccountId,
        explorerUrl: `https://stellar.expert/explorer/testnet/contract/${pqAccountId}`,
        wasmSizeBytes: fs.statSync(path.join(ROOT, "target/wasm32v1-none/release/pq_account.wasm")).size,
        state: {
          mode: pqAcctStateRes.retval.mode === 1 ? "HybridEd25519AndPq" : "PqOnly",
          allowContractDeploy: pqAcctStateRes.retval.allow_contract_deploy,
          frozen: pqAcctStateRes.retval.frozen,
          pqPkPrefixHex: Buffer.from(pqAcctStateRes.retval.pq_pk).subarray(0, 16).toString("hex"),
          ed25519PkHex: pqAcctStateRes.retval.ed25519_pk
            ? Buffer.from(pqAcctStateRes.retval.ed25519_pk).toString("hex")
            : null,
        },
      },
    },
    subAccounts: [
      {
        subId: "1001",
        label: sub1001Label,
        type: "managed",
        wAddress: w1001,
        xlmBalanceStroops: bal1001Res.retval.toString(),
        pqPkPrefixHex: Buffer.from(treasuryPq.publicKey).subarray(0, 16).toString("hex"),
      },
      {
        subId: "1002",
        label: sub1002Label,
        type: "managed",
        wAddress: w1002,
        xlmBalanceStroops: bal1002Res.retval.toString(),
        pqPkPrefixHex: Buffer.from(deskPq.publicKey).subarray(0, 16).toString("hex"),
      },
      {
        subId: derivedSubId.toString(),
        label: sovLabel,
        type: "self-derived-bit63",
        wAddress: wSov,
        xlmBalanceStroops: "0",
        pqPkPrefixHex: Buffer.from(sovereignPq.publicKey).subarray(0, 16).toString("hex"),
      },
    ],
    liveSolvencyAudit: toJsonSafe(solvencyRes.retval),
    liveVaultStats: toJsonSafe(statsRes.retval),
    transactions: txs,
    breachProofs: breachChecks,
  };

  fs.mkdirSync(path.join(ROOT, "deployments"), { recursive: true });
  fs.writeFileSync(
    path.join(ROOT, "deployments", "testnet.json"),
    JSON.stringify(deploymentManifest, null, 2)
  );

  // Save demo keys locally (gitignored) for optional further local testing
  fs.writeFileSync(
    path.join(ROOT, ".secrets.local.json"),
    JSON.stringify(
      {
        adminPqSkHex: Buffer.from(adminPq.secretKey).toString("hex"),
        treasuryPqSkHex: Buffer.from(treasuryPq.secretKey).toString("hex"),
        deskPqSkHex: Buffer.from(deskPq.secretKey).toString("hex"),
        sovereignPqSkHex: Buffer.from(sovereignPq.secretKey).toString("hex"),
        sessionEdSecret: sessionEdKp.secret(),
      },
      null,
      2
    )
  );

  console.log("\n🎉 ALL 9 LIVE STELLAR TESTNET TRANSACTIONS + 3 QUANTUM BREACH PROOFS VERIFIED!");
  console.log("Solvency:", deploymentManifest.liveSolvencyAudit);
  console.log("Vault Stats:", deploymentManifest.liveVaultStats);
  console.log("Saved manifest -> deployments/testnet.json");
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
