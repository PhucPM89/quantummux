import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";
import {
  Address,
  Contract,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  xdr,
  rpc,
} from "@stellar/stellar-sdk";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const RPC_URL = "https://soroban-testnet.stellar.org";
const XLM_SAC = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
const ARK_CTX = new TextEncoder().encode("QuantumMux:MinicryptArk:v5");
const server = new rpc.Server(RPC_URL);

const sha256 = (b) => crypto.createHash("sha256").update(b).digest();

function msgToWotsDigits(d32) {
  const digits = [];
  let csum = 0;
  for (let i = 0; i < 32; i++) {
    const hi = (d32[i] >> 4) & 0xf, lo = d32[i] & 0xf;
    digits.push(hi, lo);
    csum += (15 - hi) + (15 - lo);
  }
  digits.push((csum >> 8) & 0xf, (csum >> 4) & 0xf, csum & 0xf);
  return digits;
}

function wotsChain(pkSeed, chainIdx, startStep, steps, val) {
  let cur = Buffer.from(val);
  for (let s = 0; s < steps; s++) {
    cur = sha256(Buffer.concat([Buffer.from("QMUX:WOTS+:V5:"), pkSeed, Buffer.from([chainIdx, startStep + s]), cur]));
  }
  return cur;
}

function wotsKeygenAndSign(masterSkSeed, pkSeed, digest32) {
  const digits = msgToWotsDigits(digest32);
  const rootParts = [Buffer.from("QMUX:WOTS+:PK:"), pkSeed];
  const sigParts = [];
  for (let i = 0; i < 67; i++) {
    const skI = sha256(Buffer.concat([Buffer.from("QMUX:WOTS+:SK0:"), masterSkSeed, Buffer.from([i])]));
    const sigI = wotsChain(pkSeed, i, 0, digits[i], skI);
    sigParts.push(sigI);
    const pkI = wotsChain(pkSeed, i, digits[i], 15 - digits[i], sigI);
    rootParts.push(pkI);
  }
  return { pkRoot: sha256(Buffer.concat(rootParts)), sig: Buffer.concat(sigParts) };
}

async function retry(fn, label) {
  for (let i = 1; i <= 5; i++) {
    try { return await fn(); } catch (e) {
      if (i === 5) throw e;
      await new Promise((r) => setTimeout(r, i * 2500));
    }
  }
}

async function fundKp() {
  const kp = Keypair.random();
  const r = await fetch(`https://friendbot.stellar.org?addr=${kp.publicKey()}`);
  if (!r.ok) throw new Error(`Friendbot ${r.status}`);
  await new Promise((res) => setTimeout(res, 2000));
  return kp;
}

async function sendTx(kp, op, label) {
  return retry(async () => {
    const acc = await server.getAccount(kp.publicKey());
    const built = new TransactionBuilder(acc, { fee: "5000000", networkPassphrase: Networks.TESTNET })
      .addOperation(op).setTimeout(120).build();
    const sim = await server.simulateTransaction(built);
    if (rpc.Api.isSimulationError(sim)) throw new Error(`${label} sim error: ${sim.error}`);
    const prep = await server.prepareTransaction(built);
    prep.sign(kp);
    const sent = await server.sendTransaction(prep);
    if (sent.status === "ERROR") throw new Error(`${label} send ERROR`);
    for (let i = 0; i < 45; i++) {
      await new Promise((r) => setTimeout(r, 1500));
      const res = await server.getTransaction(sent.hash);
      if (res.status === "SUCCESS") {
        console.log(`OK [${label}] TX=${sent.hash} ledger=${res.ledger} minResourceFee=${sim.minResourceFee}`);
        return { hash: sent.hash, ledger: res.ledger, minResourceFee: sim.minResourceFee, retval: res.returnValue ? scValToNative(res.returnValue) : null, raw: res };
      }
      if (res.status === "FAILED") throw new Error(`${label} FAILED`);
    }
    throw new Error(`${label} timeout`);
  }, label);
}

async function simRead(kp, cid, method, args = []) {
  const acc = await server.getAccount(kp.publicKey());
  const tx = new TransactionBuilder(acc, { fee: "100000", networkPassphrase: Networks.TESTNET })
    .addOperation(new Contract(cid).call(method, ...args)).setTimeout(30).build();
  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) throw new Error(`${method}: ${"error" in sim ? sim.error : "err"}`);
  return scValToNative(sim.result.retval);
}

async function main() {
  const wasmPath = path.join(ROOT, "target/wasm32v1-none/release/minicrypt_ark.optimized.wasm");
  const wasm = fs.readFileSync(wasmPath);
  const [owner, safeHaven] = await Promise.all([fundKp(), fundKp()]);

  await sendTx(owner, Operation.uploadContractWasm({ wasm }), "upload-minicrypt-ark");
  const wasmHash = sha256(wasm);
  const dep = await sendTx(
    owner,
    Operation.createCustomContract({ address: Address.fromString(owner.publicKey()), wasmHash, salt: crypto.randomBytes(32), constructorArgs: [] }),
    "deploy-minicrypt-ark"
  );
  const cid = Address.fromScVal(dep.raw.returnValue).toString();
  console.log("MinicryptWotsArk ID:", cid);

  // Vault #1: RFC-8391 WOTS+ Pure SHA-256 Lattice-Break Nuclear Kill-Switch
  const pq1 = ml_dsa65.keygen();
  const wotsSkSeed = crypto.randomBytes(32);
  const wotsPkSeed = crypto.randomBytes(32);
  const seedPre1 = crypto.randomBytes(32);
  const seedCommit1 = await simRead(owner, cid, "compute_seed_commitment", [xdr.ScVal.scvBytes(seedPre1)]);
  const { pkRoot: wotsRoot1 } = wotsKeygenAndSign(wotsSkSeed, wotsPkSeed, Buffer.alloc(32, 0));

  const v1Tx = await sendTx(
    owner,
    new Contract(cid).call(
      "create_minicrypt_vault",
      Address.fromString(owner.publicKey()).toScVal(),
      Address.fromString(XLM_SAC).toScVal(),
      nativeToScVal("WOTS+ Pure SHA-256 Nuclear Vault", { type: "string" }),
      xdr.ScVal.scvBytes(Buffer.from(pq1.publicKey)),
      xdr.ScVal.scvBytes(wotsPkSeed),
      xdr.ScVal.scvBytes(wotsRoot1),
      xdr.ScVal.scvBytes(Buffer.from(seedCommit1)),
      nativeToScVal(50_000_000n, { type: "i128" })
    ),
    "create-wots-vault-1"
  );
  const vid1 = Number(v1Tx.retval);

  const sweepDigest = await simRead(owner, cid, "preview_wots_sweep_digest", [
    nativeToScVal(BigInt(vid1), { type: "u64" }),
    Address.fromString(safeHaven.publicKey()).toScVal(),
    nativeToScVal(50_000_000n, { type: "i128" }),
  ]);
  const { sig: wotsSig } = wotsKeygenAndSign(wotsSkSeed, wotsPkSeed, Buffer.from(sweepDigest));
  const sweepTx = await sendTx(
    owner,
    new Contract(cid).call(
      "execute_wots_emergency_sweep",
      nativeToScVal(BigInt(vid1), { type: "u64" }),
      Address.fromString(safeHaven.publicKey()).toScVal(),
      xdr.ScVal.scvBytes(wotsSig)
    ),
    "execute-rfc8391-wots-sweep"
  );

  // Vault #2: 2-Phase Grover-Safe Commit-Reveal Seed Recovery -> New CAP-87 ML-DSA-65 Key!
  const pq2Old = ml_dsa65.keygen();
  const pq2New = ml_dsa65.keygen();
  const seedPre2 = crypto.randomBytes(32);
  const seedCommit2 = await simRead(owner, cid, "compute_seed_commitment", [xdr.ScVal.scvBytes(seedPre2)]);
  const v2Tx = await sendTx(
    owner,
    new Contract(cid).call(
      "create_minicrypt_vault",
      Address.fromString(owner.publicKey()).toScVal(),
      Address.fromString(XLM_SAC).toScVal(),
      nativeToScVal("Grover-Safe Seed Recovery Ark", { type: "string" }),
      xdr.ScVal.scvBytes(Buffer.from(pq2Old.publicKey)),
      xdr.ScVal.scvBytes(crypto.randomBytes(32)),
      xdr.ScVal.scvBytes(crypto.randomBytes(32)),
      xdr.ScVal.scvBytes(Buffer.from(seedCommit2)),
      nativeToScVal(25_000_000n, { type: "i128" })
    ),
    "create-seed-ark-2"
  );
  const vid2 = Number(v2Tx.retval);

  const commitH = await simRead(owner, cid, "preview_seed_rescue_commit", [
    nativeToScVal(BigInt(vid2), { type: "u64" }),
    Address.fromString(owner.publicKey()).toScVal(),
    xdr.ScVal.scvBytes(seedPre2),
    xdr.ScVal.scvBytes(Buffer.from(pq2New.publicKey)),
  ]);
  const commitTx = await sendTx(
    owner,
    new Contract(cid).call(
      "commit_seed_rescue",
      nativeToScVal(BigInt(vid2), { type: "u64" }),
      Address.fromString(owner.publicKey()).toScVal(),
      xdr.ScVal.scvBytes(Buffer.from(commitH))
    ),
    "commit-seed-rescue-phase1"
  );

  // Wait ~12s for >= 2 ledgers anti-frontrun delay
  await new Promise((r) => setTimeout(r, 12000));
  const popMsg = await simRead(owner, cid, "preview_mldsa_pop_msg", [
    nativeToScVal(BigInt(vid2), { type: "u64" }),
    Address.fromString(owner.publicKey()).toScVal(),
    xdr.ScVal.scvBytes(Buffer.from(pq2New.publicKey)),
  ]);
  const popSig = ml_dsa65.sign(new Uint8Array(Buffer.from(popMsg)), pq2New.secretKey, { context: ARK_CTX });
  const revealTx = await sendTx(
    owner,
    new Contract(cid).call(
      "reveal_seed_rescue_to_mldsa65",
      nativeToScVal(BigInt(vid2), { type: "u64" }),
      Address.fromString(owner.publicKey()).toScVal(),
      xdr.ScVal.scvBytes(seedPre2),
      xdr.ScVal.scvBytes(Buffer.from(pq2New.publicKey)),
      xdr.ScVal.scvBytes(Buffer.from(popSig))
    ),
    "reveal-seed-rescue-to-mldsa65"
  );

  const stats = await simRead(owner, cid, "get_stats");
  const sol = await simRead(owner, cid, "audit_solvency", [Address.fromString(XLM_SAC).toScVal()]);
  console.log("LIVE STATS:", stats);
  console.log("SOLVENCY:", sol);
  if (!sol.is_solvent || sol.live_balance !== sol.total_accounted) throw new Error("Solvency drift!");

  const manifest = {
    version: "5.0.0",
    deployedAt: new Date().toISOString(),
    contractId: cid,
    wasmSizeBytes: wasm.length,
    txs: {
      deploy: { hash: dep.hash, ledger: dep.ledger },
      wotsEmergencySweep: { hash: sweepTx.hash, ledger: sweepTx.ledger, minResourceFee: sweepTx.minResourceFee },
      seedCommitPhase1: { hash: commitTx.hash, ledger: commitTx.ledger },
      seedRevealToMlDsa65: { hash: revealTx.hash, ledger: revealTx.ledger, minResourceFee: revealTx.minResourceFee },
    },
    stats: {
      vaultCount: Number(stats.vault_count),
      wotsVerifications: Number(stats.wots_verifications),
      wotsSweepsExecuted: Number(stats.wots_sweeps_executed),
      seedRescuesExecuted: Number(stats.seed_rescues_executed),
      totalRescuedStroops: String(stats.total_rescued_stroops),
    },
    solvency: { live: String(sol.live_balance), accounted: String(sol.total_accounted), isSolvent: Boolean(sol.is_solvent) },
  };
  fs.writeFileSync(path.join(ROOT, "deployments/v5-minicrypt.json"), JSON.stringify(manifest, null, 2));
  console.log("=== QUANTUMMUX v5.0 MINICRYPT WOTS+ ARK LIVE ON TESTNET! ===");
}

main().catch((e) => { console.error("FAILED:", e); process.exit(1); });
