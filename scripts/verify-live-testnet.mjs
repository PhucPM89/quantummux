import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  Account,
  Address,
  Contract,
  Networks,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  rpc,
} from "@stellar/stellar-sdk";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "deployments", "testnet.json"), "utf8"));
const server = new rpc.Server(manifest.rpcUrl);
const DUMMY = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

async function readContract(contractId, method, args = []) {
  const tx = new TransactionBuilder(new Account(DUMMY, "0"), {
    fee: "100000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(new Contract(contractId).call(method, ...args))
    .setTimeout(60)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (rpc.Api.isSimulationError(sim)) throw new Error(`${method} failed: ${sim.error}`);
  return scValToNative(sim.result.retval);
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function main() {
  const qmux = manifest.contracts.quantumMux.contractId;
  const pqAcct = manifest.contracts.pqAccount.contractId;
  const xlm = manifest.xlmSac;
  console.log("=== QuantumMux v3.0 Independent Zero-Key Live Audit ===");
  console.log("QuantumMux v3.0:", qmux);
  console.log("PqAccount      :", pqAcct);

  for (const sub of manifest.subAccounts) {
    assert(StrKey.isValidMuxedContract(sub.muxedWAddress), `Invalid W... ${sub.muxedWAddress}`);
    const decoded = Buffer.from(StrKey.decodeMuxedContract(sub.muxedWAddress));
    assert(StrKey.encodeContract(decoded.subarray(0, 32)) === qmux, "CID mismatch");
    const sid = decoded.readBigUInt64BE(32);
    assert(sid.toString() === sub.subId, "subId mismatch");
    const onChainSub = await readContract(qmux, "get_sub_account", [nativeToScVal(sid, { type: "u64" })]);
    assert(onChainSub.pq_pk.length === 1952, "ML-DSA-65 pk != 1952B");
    const bal = await readContract(qmux, "get_sub_balance", [
      nativeToScVal(sid, { type: "u64" }),
      Address.fromString(xlm).toScVal(),
    ]);
    console.log(`  OK Sub #${sub.subId} (${sub.label}) | pk=1952B | XLM=${(Number(bal) / 1e7).toFixed(4)}`);
  }

  const sol = await readContract(qmux, "audit_solvency", [Address.fromString(xlm).toScVal()]);
  const drift = BigInt(sol.live_balance) - BigInt(sol.total_accounted);
  assert(sol.is_solvent && drift === 0n, `Solvency drift! live=${sol.live_balance} accounted=${sol.total_accounted}`);
  console.log(`  OK Solvency: live=${(Number(sol.live_balance) / 1e7).toFixed(4)} XLM == accounted=${(Number(sol.total_accounted) / 1e7).toFixed(4)} XLM (drift=0 stroops)`);

  const qday = await readContract(qmux, "get_qday_status", [Address.fromString(xlm).toScVal()]);
  assert(Buffer.from(qday.canary_pk).toString("hex") === manifest.numsCanary.pkHex, "NUMS canary mismatch");
  assert(qday.qday_active === false, "Unexpected Q-Day trigger");
  assert(BigInt(qday.bounty_balance) >= 100_000_000n, "NUMS bounty missing");
  console.log(`  OK NUMS Proof-of-Shor Canary: ${manifest.numsCanary.stellarAddress} | bounty=${(Number(qday.bounty_balance) / 1e7).toFixed(2)} XLM`);

  const hp = await readContract(qmux, "get_honeypot", [nativeToScVal(9999n, { type: "u64" })]);
  assert(hp && hp.trip_count >= 1, "Honeypot #9999 missing or never tested");
  console.log(`  OK Live Published-Key Honeypot #9999: armed=${!hp.tripped} | verified_traps=${hp.trip_count}`);

  const mb = await readContract(qmux, "get_merkle_batch", [nativeToScVal(1n, { type: "u64" })]);
  assert(mb.leaf_count === 1024 && mb.claimed_count >= 1, "1,024-leaf Merkle batch verification failed");
  const leaf0Claimed = await readContract(qmux, "is_merkle_leaf_claimed", [
    nativeToScVal(1n, { type: "u64" }),
    nativeToScVal(0, { type: "u32" }),
  ]);
  assert(leaf0Claimed === true, "Leaf #0 bitmap bit not set");
  console.log(`  OK 1,024-Leaf Grover-Safe Merkle Batch #1: claimed=${mb.claimed_count}/${mb.leaf_count} | remaining=${(Number(mb.remaining_amount) / 1e7).toFixed(4)} XLM (3.23 B/recipient)`);

  const sess1001 = await readContract(qmux, "get_session", [nativeToScVal(1001n, { type: "u64" })]);
  assert(sess1001 && sess1001.revoked === true, "#1001 session not revoked");
  const g1001 = await readContract(qmux, "get_guardians", [nativeToScVal(1001n, { type: "u64" })]);
  assert(g1001 && g1001.threshold === 2 && g1001.guardian_pk_hashes.length === 3, "2-of-3 guardians mismatch");
  console.log(`  OK #1001 Kill Switch (revoked=true) + 2-of-3 PQ Guardians (timelock=${g1001.timelock_seconds}s)`);

  const pqState = await readContract(pqAcct, "get_state", []);
  assert(pqState.pq_pk.length === 1952, "PqAccount ML-DSA-65 pk != 1952B");
  console.log(`  OK PqAccount Smart Account (__check_auth): mode=${JSON.stringify(pqState.mode)} | pk=1952B`);

  console.log("=== ALL LIVE STELLAR PROTOCOL 30 v3.0 CHECKS PASSED (0 KEYS, 0 DRIFT) ===");
}

main().catch((e) => {
  console.error("AUDIT FAILED:", e);
  process.exit(1);
});
