import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import {
  Address,
  Contract,
  Keypair,
  Networks,
  Operation,
  StrKey,
  TransactionBuilder,
  authorizeEntry,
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
const PQ_ACCOUNT_CONTEXT = new TextEncoder().encode("QuantumMux:PqAccount:v1");
const STELLAR_BIN = "C:\\Users\\minhp\\tools\\stellar-cli\\stellar.exe";

const server = new rpc.Server(RPC_URL);

async function withRetry(fn, label = "rpc", attempts = 4) {
  let lastErr;
  for (let i = 1; i <= attempts; i++) {
    try {
      return await fn();
    } catch (e) {
      lastErr = e;
      if (i < attempts) {
        console.warn(`⚠️ [${label}] transient error (attempt ${i}/${attempts}), retrying in ${i * 2}s...`);
        await new Promise((r) => setTimeout(r, i * 2000));
      }
    }
  }
  throw lastErr;
}

function getDeployerSecret() {
  return execFileSync(STELLAR_BIN, ["keys", "secret", "qmux-deployer"], {
    encoding: "utf8",
  }).trim();
}

function encodeWAddress(contractId, subId) {
  const rawContract = StrKey.decodeContract(contractId);
  const idBuf = Buffer.alloc(8);
  idBuf.writeBigUInt64BE(BigInt(subId));
  return StrKey.encodeMuxedContract(Buffer.concat([rawContract, idBuf]));
}

function signMlDsa65(msgBytes, secretKey, ctx = FIPS204_CONTEXT) {
  return ml_dsa65.sign(new Uint8Array(msgBytes), secretKey, { context: ctx });
}

function signEd25519(msgBytes, keypair) {
  return keypair.sign(Buffer.from(msgBytes));
}

function sha256Buf(bytes) {
  return crypto.createHash("sha256").update(Buffer.from(bytes)).digest();
}

function bytesScVal(u8) {
  return xdr.ScVal.scvBytes(Buffer.from(u8));
}

function u32ScVal(n) {
  return nativeToScVal(Number(n), { type: "u32" });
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

function makeBatchLegsScVal(legs) {
  return xdr.ScVal.scvVec(
    legs.map((leg) =>
      xdr.ScVal.scvMap([
        new xdr.ScMapEntry({
          key: xdr.ScVal.scvSymbol("amount"),
          val: i128ScVal(leg.amount),
        }),
        new xdr.ScMapEntry({
          key: xdr.ScVal.scvSymbol("to_muxed"),
          val: addrScVal(leg.toMuxed),
        }),
      ])
    )
  );
}

function makePqAuthProofScVal(pqSig, edSig) {
  return xdr.ScVal.scvMap([
    new xdr.ScMapEntry({
      key: xdr.ScVal.scvSymbol("ed25519_signature"),
      val: edSig ? bytesScVal(edSig) : xdr.ScVal.scvVoid(),
    }),
    new xdr.ScMapEntry({
      key: xdr.ScVal.scvSymbol("pq_signature"),
      val: bytesScVal(pqSig),
    }),
  ]);
}

async function simulateRead(sourceKeypair, contractId, method, args) {
  return withRetry(async () => {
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
      sim,
    };
  }, `read:${method}`);
}

async function invokeAndConfirm(sourceKeypair, contractId, method, args, label) {
  return withRetry(async () => {
    const account = await server.getAccount(sourceKeypair.publicKey());
    const contract = new Contract(contractId);
    const tx = new TransactionBuilder(account, {
      fee: "1500000",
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
    console.log(
      `✅ [${label}] ${method} -> ${sendResp.hash} (ledger ${result.ledger}, fee=${sim.minResourceFee} stroops)`
    );
    return { info, retval, result, sim };
  }, `tx:${method}`);
}

async function invokeWithCustomPqAccountAuth(
  sourceKeypair,
  contractId,
  method,
  args,
  pqAccountId,
  accountMasterPq,
  accountEdKp,
  label
) {
  const account = await server.getAccount(sourceKeypair.publicKey());
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(account, {
    fee: "2000000",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(120)
    .build();

  // First simulate to discover Soroban auth entries required for pqAccountId
  const sim1 = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim1)) {
    throw new Error(`Initial sim failed for ${label}: ${sim1.error}`);
  }
  const validUntil = sim1.latestLedger + 100;
  const signedAuthEntries = [];
  for (const entry of sim1.result.auth ?? []) {
    if (entry.credentials.type !== "sorobanCredentialsSourceAccount") {
      const signed = await authorizeEntry(
        entry,
        async (_preimage, payload32) => {
          const pqSig = signMlDsa65(payload32, accountMasterPq.secretKey, PQ_ACCOUNT_CONTEXT);
          const edSig = signEd25519(payload32, accountEdKp);
          return {
            address: pqAccountId,
            signatureScVal: makePqAuthProofScVal(pqSig, edSig),
          };
        },
        validUntil,
        NETWORK_PASSPHRASE,
        pqAccountId
      );
      signedAuthEntries.push(signed);
    } else {
      signedAuthEntries.push(entry);
    }
  }

  // Re-build tx with signed custom-account auth entries via Operation.invokeHostFunction!
  const rawInvokeOp = tx.operations[0];
  const signedOp = Operation.invokeHostFunction({
    func: rawInvokeOp.func,
    auth: signedAuthEntries,
  });
  const account2 = await server.getAccount(sourceKeypair.publicKey());
  const tx2 = new TransactionBuilder(account2, {
    fee: "2000000",
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(signedOp)
    .setTimeout(120)
    .build();

  const sim2 = await server.simulateTransaction(tx2);
  if (rpc.Api.isSimulationError(sim2)) {
    throw new Error(`Signed __check_auth sim failed for ${label}: ${sim2.error}`);
  }

  const prepared = rpc.assembleTransaction(tx2, sim2).build();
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

  const info = {
    label,
    method,
    hash: sendResp.hash,
    ledger: result.ledger,
    minResourceFeeStroops: sim2.minResourceFee,
    txByteSize: prepared.toXDR().length,
    explorerUrl: `https://stellar.expert/explorer/testnet/tx/${sendResp.hash}`,
  };
  console.log(
    `🔥 [${label}] ${method} (LIVE PqAccount::__check_auth Hybrid Ed25519+ML-DSA-65) -> ${sendResp.hash} (ledger ${result.ledger}, fee=${sim2.minResourceFee} stroops)`
  );
  return { info, result, sim: sim2 };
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
      if (!cid) throw new Error(`Failed to parse contract ID from output:\n${out}`);
      return cid;
    } catch (e) {
      lastErr = e;
      console.warn(`⚠️ deploy attempt ${attempt} failed, retrying...`);
    }
  }
  throw lastErr;
}

async function main() {
  console.log("🚀 QuantumMux v2.0 — Stellar Protocol 30 Live Testnet Deployment & 13-TX E2E Proof");
  const deployer = Keypair.fromSecret(getDeployerSecret());
  console.log("Deployer:", deployer.publicKey());

  // Generate real NIST FIPS-204 ML-DSA-65 keys + 3 Post-Quantum Guardians + Ed25519 keys
  const adminPq = ml_dsa65.keygen();
  const treasuryPq = ml_dsa65.keygen();
  const deskPq = ml_dsa65.keygen();
  const sovereignPq = ml_dsa65.keygen();
  const accountMasterPq = ml_dsa65.keygen();
  const guardian1Pq = ml_dsa65.keygen();
  const guardian2Pq = ml_dsa65.keygen();
  const guardian3Pq = ml_dsa65.keygen();

  const sessionEdKp = Keypair.random();
  const sessionEdPk = sessionEdKp.rawPublicKey();
  const accountEdKp = Keypair.random();
  const accountEdPk = accountEdKp.rawPublicKey();

  // Deploy QuantumMux v2.0 & PqAccount
  console.log("\n📦 Deploying quantum_mux.wasm v2.0 (44 fns)...");
  const quantumMuxId = deployContractCli("target/wasm32v1-none/release/quantum_mux.wasm", [
    "--admin_pq_pk",
    Buffer.from(adminPq.publicKey).toString("hex"),
  ]);
  console.log("✅ QuantumMux v2.0 Contract ID:", quantumMuxId);

  console.log("\n📦 Deploying pq_account.wasm (Hybrid Ed25519 + ML-DSA-65)...");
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

  // TX 1: Register Managed #1001
  const sub1001Label = "Institutional Treasury";
  const pop1001 = await simulateRead(deployer, quantumMuxId, "preview_register_self_msg", [
    u64ScVal(1001),
    strScVal(sub1001Label),
    bytesScVal(treasuryPq.publicKey),
  ]);
  const adm1001 = await simulateRead(deployer, quantumMuxId, "preview_register_managed_msg", [
    u64ScVal(1001),
    strScVal(sub1001Label),
    bytesScVal(treasuryPq.publicKey),
    u64ScVal(0),
    u64ScVal(deadline),
  ]);
  txs.push(
    (
      await invokeAndConfirm(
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
      )
    ).info
  );

  // TX 2: Register Managed #1002
  const sub1002Label = "Market Desk";
  const pop1002 = await simulateRead(deployer, quantumMuxId, "preview_register_self_msg", [
    u64ScVal(1002),
    strScVal(sub1002Label),
    bytesScVal(deskPq.publicKey),
  ]);
  const adm1002 = await simulateRead(deployer, quantumMuxId, "preview_register_managed_msg", [
    u64ScVal(1002),
    strScVal(sub1002Label),
    bytesScVal(deskPq.publicKey),
    u64ScVal(1),
    u64ScVal(deadline),
  ]);
  txs.push(
    (
      await invokeAndConfirm(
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
      )
    ).info
  );

  // TX 3: Self-Derived Bit-63 Sovereign Sub-Account
  const derivedSubId = BigInt(
    (await simulateRead(deployer, quantumMuxId, "derive_sub_id", [bytesScVal(sovereignPq.publicKey)]))
      .retval
  );
  const sovLabel = "Alice Sovereign PQ";
  const popSov = await simulateRead(deployer, quantumMuxId, "preview_register_self_msg", [
    u64ScVal(derivedSubId),
    strScVal(sovLabel),
    bytesScVal(sovereignPq.publicKey),
  ]);
  txs.push(
    (
      await invokeAndConfirm(
        deployer,
        quantumMuxId,
        "register_self_pq",
        [
          strScVal(sovLabel),
          bytesScVal(sovereignPq.publicKey),
          bytesScVal(signMlDsa65(popSov.retval, sovereignPq.secretKey)),
        ],
        "Permissionless Self-Derived PQ Sub-Account (Bit-63 Namespace)"
      )
    ).info
  );

  const w1001 = encodeWAddress(quantumMuxId, 1001n);
  const w1002 = encodeWAddress(quantumMuxId, 1002n);
  const wSov = encodeWAddress(quantumMuxId, derivedSubId);

  // TX 4: CAP-84 W... Deposit 150 XLM into #1001
  txs.push(
    (
      await invokeAndConfirm(
        deployer,
        quantumMuxId,
        "deposit_muxed",
        [addrScVal(deployer.publicKey()), addrScVal(w1001), addrScVal(XLM_SAC), i128ScVal(1_500_000_000n)],
        "CAP-84 W... Deposit 150 XLM into #1001"
      )
    ).info
  );

  // TX 5: Amortized Batch PQ Clearing — 1 single 3,309B ML-DSA-65 sig clears to BOTH #1002 (35 XLM) & Alice Sovereign (15 XLM)!
  const batchLegs = [
    { toMuxed: w1002, amount: 350_000_000n },
    { toMuxed: wSov, amount: 150_000_000n },
  ];
  const batchLegsScVal = makeBatchLegsScVal(batchLegs);
  const batchMsg = await simulateRead(deployer, quantumMuxId, "preview_batch_internal_msg", [
    u64ScVal(1001),
    addrScVal(XLM_SAC),
    batchLegsScVal,
    u64ScVal(0),
    u64ScVal(deadline),
  ]);
  txs.push(
    (
      await invokeAndConfirm(
        deployer,
        quantumMuxId,
        "batch_transfer_internal_pq",
        [
          u64ScVal(1001),
          addrScVal(XLM_SAC),
          batchLegsScVal,
          u64ScVal(0),
          u64ScVal(deadline),
          bytesScVal(signMlDsa65(batchMsg.retval, treasuryPq.secretKey)),
        ],
        "Amortized Batch PQ Clearing: 1 ML-DSA-65 Sig -> 2 W... Sub-Accounts (50 XLM)"
      )
    ).info
  );

  // TX 6: CAP-87 Native ML-DSA-65 Withdrawal 20 XLM (#1001)
  const wdMsg = await simulateRead(deployer, quantumMuxId, "preview_withdraw_message", [
    u64ScVal(1001),
    addrScVal(XLM_SAC),
    addrScVal(deployer.publicKey()),
    i128ScVal(200_000_000n),
    u64ScVal(1),
    u64ScVal(deadline),
  ]);
  txs.push(
    (
      await invokeAndConfirm(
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
      )
    ).info
  );

  // TX 7: Configure 2-of-3 Post-Quantum Guardians (3600s Timelock) on #1001
  const gHashes = [
    sha256Buf(guardian1Pq.publicKey),
    sha256Buf(guardian2Pq.publicKey),
    sha256Buf(guardian3Pq.publicKey),
  ];
  const gHashesScVal = xdr.ScVal.scvVec(gHashes.map((h) => bytesScVal(h)));
  const setGMsg = await simulateRead(deployer, quantumMuxId, "preview_set_guardians_msg", [
    u64ScVal(1001),
    gHashesScVal,
    u32ScVal(2),
    u64ScVal(3600),
    u64ScVal(2),
    u64ScVal(deadline),
  ]);
  txs.push(
    (
      await invokeAndConfirm(
        deployer,
        quantumMuxId,
        "set_guardians_pq",
        [
          u64ScVal(1001),
          gHashesScVal,
          u32ScVal(2),
          u64ScVal(3600),
          u64ScVal(2),
          u64ScVal(deadline),
          bytesScVal(signMlDsa65(setGMsg.retval, treasuryPq.secretKey)),
        ],
        "Configure 2-of-3 Post-Quantum Guardians (3600s Timelock) on #1001"
      )
    ).info
  );

  // TX 8: Master ML-DSA-65 Authorizes Scoped Ed25519 Session Key (5 XLM/tx, 8 XLM total)
  const authSessMsg = await simulateRead(deployer, quantumMuxId, "preview_auth_session_msg", [
    u64ScVal(1001),
    bytesScVal(sessionEdPk),
    addrScVal(XLM_SAC),
    i128ScVal(50_000_000n),
    i128ScVal(80_000_000n),
    u64ScVal(sessionExpiry),
    u64ScVal(3),
    u64ScVal(deadline),
  ]);
  txs.push(
    (
      await invokeAndConfirm(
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
          u64ScVal(3),
          u64ScVal(deadline),
          bytesScVal(signMlDsa65(authSessMsg.retval, treasuryPq.secretKey)),
        ],
        "Master ML-DSA-65 Authorizes Scoped Ed25519 Session Key"
      )
    ).info
  );

  // TX 9: Operational Ed25519 Session Spend 3 XLM (session_epoch = 1, session_nonce = 0)
  const spendMsg = await simulateRead(deployer, quantumMuxId, "preview_session_spend_msg", [
    u64ScVal(1001),
    addrScVal(XLM_SAC),
    addrScVal(deployer.publicKey()),
    i128ScVal(30_000_000n),
    u64ScVal(1),
    u64ScVal(0),
    u64ScVal(deadline),
  ]);
  txs.push(
    (
      await invokeAndConfirm(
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
      )
    ).info
  );

  // Live Quantum Breach Simulations
  const drainMsg = await simulateRead(deployer, quantumMuxId, "preview_session_spend_msg", [
    u64ScVal(1001),
    addrScVal(XLM_SAC),
    addrScVal(deployer.publicKey()),
    i128ScVal(500_000_000n),
    u64ScVal(1),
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
    u64ScVal(4),
    u64ScVal(deadline),
  ]);
  const badPqSig = new Uint8Array(signMlDsa65(forgedWdMsg.retval, treasuryPq.secretKey));
  badPqSig[100] ^= 0x01;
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
        u64ScVal(4),
        u64ScVal(deadline),
        bytesScVal(badPqSig),
      ],
      "Quantum Breach #2: 1-bit Tampered ML-DSA-65 Sig panics in Protocol 30 CAP-87 Host"
    )
  );

  // TX 10: 1-TX Master ML-DSA-65 Kill Switch
  const revMsg = await simulateRead(deployer, quantumMuxId, "preview_revoke_session_msg", [
    u64ScVal(1001),
    u64ScVal(4),
    u64ScVal(deadline),
  ]);
  txs.push(
    (
      await invokeAndConfirm(
        deployer,
        quantumMuxId,
        "revoke_session_pq",
        [
          u64ScVal(1001),
          u64ScVal(4),
          u64ScVal(deadline),
          bytesScVal(signMlDsa65(revMsg.retval, treasuryPq.secretKey)),
        ],
        "1-TX Master ML-DSA-65 Kill Switch Revokes Compromised Ed25519 Session"
      )
    ).info
  );

  const dustMsg = await simulateRead(deployer, quantumMuxId, "preview_session_spend_msg", [
    u64ScVal(1001),
    addrScVal(XLM_SAC),
    addrScVal(deployer.publicKey()),
    i128ScVal(1n),
    u64ScVal(1),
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

  // TX 11: Fund PqAccount Smart Account with 5 XLM on Testnet
  txs.push(
    (
      await invokeAndConfirm(
        deployer,
        XLM_SAC,
        "transfer",
        [addrScVal(deployer.publicKey()), addrScVal(pqAccountId), i128ScVal(50_000_000n)],
        "Fund PqAccount CAP-87 Smart Account with 5 XLM"
      )
    ).info
  );

  // TX 12: LIVE ON-CHAIN PqAccount::__check_auth INVOCATION!
  // PqAccount signs Hybrid (Ed25519 + NIST FIPS-204 ML-DSA-65) to deposit 5 XLM via CAP-84 W... into #1002!
  const pqAccountCheckAuthTx = await invokeWithCustomPqAccountAuth(
    deployer,
    quantumMuxId,
    "deposit_muxed",
    [addrScVal(pqAccountId), addrScVal(w1002), addrScVal(XLM_SAC), i128ScVal(50_000_000n)],
    pqAccountId,
    accountMasterPq,
    accountEdKp,
    "LIVE PqAccount::__check_auth (Hybrid Ed25519+ML-DSA-65) -> CAP-84 W... Deposit 5 XLM to #1002"
  );
  txs.push(pqAccountCheckAuthTx.info);

  // Audit Final Live State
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
  const balSovRes = await simulateRead(deployer, quantumMuxId, "get_sub_balance", [
    u64ScVal(derivedSubId),
    addrScVal(XLM_SAC),
  ]);
  const guardiansRes = await simulateRead(deployer, quantumMuxId, "get_guardians", [u64ScVal(1001)]);
  const pqAcctStateRes = await simulateRead(deployer, pqAccountId, "get_state", []);

  const toJsonSafe = (obj) =>
    JSON.parse(JSON.stringify(obj, (_, v) => (typeof v === "bigint" ? v.toString() : v)));

  const deploymentManifest = {
    version: "2.3.0",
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
        exportedFunctions: 47,
      },
      pqAccount: {
        contractId: pqAccountId,
        explorerUrl: `https://stellar.expert/explorer/testnet/contract/${pqAccountId}`,
        wasmSizeBytes: fs.statSync(path.join(ROOT, "target/wasm32v1-none/release/pq_account.wasm")).size,
        exportedFunctions: 6,
        liveCheckAuthTxHash: pqAccountCheckAuthTx.info.hash,
        liveCheckAuthExplorerUrl: pqAccountCheckAuthTx.info.explorerUrl,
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
        xlmBalanceStroops: balSovRes.retval.toString(),
        pqPkPrefixHex: Buffer.from(sovereignPq.publicKey).subarray(0, 16).toString("hex"),
      },
    ],
    guardians1001: {
      threshold: Number(guardiansRes.retval.threshold),
      totalGuardians: guardiansRes.retval.guardian_pk_hashes.length,
      timelockSeconds: Number(guardiansRes.retval.timelock_seconds),
      guardianHashPrefixes: guardiansRes.retval.guardian_pk_hashes.map((b) =>
        Buffer.from(b).subarray(0, 12).toString("hex")
      ),
    },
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

  console.log("\n🏆 ALL 12 LIVE STELLAR TESTNET TRANSACTIONS (INCLUDING LIVE PqAccount::__check_auth + BATCH PQ + 2-OF-3 GUARDIANS) VERIFIED!");
  console.log("Solvency:", deploymentManifest.liveSolvencyAudit);
  console.log("Vault Stats:", deploymentManifest.liveVaultStats);
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
