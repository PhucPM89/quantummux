/**
 * QuantumMux v3.0 — Open-Source Zero-Key Watchtower Daemon
 *
 * Monitors live Stellar Protocol 30 on-chain invariants with ZERO private keys:
 *  1. Hard Solvency Invariant (live_balance == total_accounted, drift == 0 stroops)
 *  2. Zero-Oracle NUMS Proof-of-Shor Global Q-Day Circuit Breaker status & bounty
 *  3. Active Published-Key Breach Honeypot (#9999) trip count & hot-session revocation
 *  4. 1,024-Recipient Grover-Safe PQ Merkle Batch escrow & claim progress
 *  5. Pending 2-of-3 Post-Quantum Guardian Recovery Veto Alerts (3600s timelock window)
 *
 * Usage: cd watchtower && npm install && node quantummux-watchtower.mjs --once
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Account, Address, Contract, Networks, TransactionBuilder, nativeToScVal, scValToNative, rpc } from "@stellar/stellar-sdk";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../deployments/testnet.json"), "utf8"));
const server = new rpc.Server(manifest.rpcUrl);
const DUMMY = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const CID = manifest.contracts.quantumMux.contractId;
const XLM = manifest.xlmSac;

async function view(method, args = []) {
  const tx = new TransactionBuilder(new Account(DUMMY, "0"), {
    fee: "100000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(new Contract(CID).call(method, ...args))
    .setTimeout(30)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) {
    throw new Error(rpc.Api.isSimulationError(sim) ? sim.error : `View ${method} failed`);
  }
  return scValToNative(sim.result.retval);
}

async function scanOnce() {
  const latest = await server.getLatestLedger();
  const [solvency, qday, hp9999, sess9999, merkle1, rec1001] = await Promise.all([
    view("audit_solvency", [Address.fromString(XLM).toScVal()]),
    view("get_qday_status", [Address.fromString(XLM).toScVal()]),
    view("get_honeypot", [nativeToScVal(9999n, { type: "u64" })]),
    view("get_session", [nativeToScVal(9999n, { type: "u64" })]),
    view("get_merkle_batch", [nativeToScVal(1n, { type: "u64" })]),
    view("get_recovery", [nativeToScVal(1001n, { type: "u64" })]),
  ]);

  const drift = BigInt(solvency.live_balance) - BigInt(solvency.total_accounted);
  console.log(`[QuantumMux Watchtower] ledger=#${latest.sequence} (Protocol ${latest.protocolVersion}) | vault=${CID}`);
  console.log(`  1. Solvency Invariant : ${(Number(solvency.live_balance) / 1e7).toFixed(4)} XLM live == ${(Number(solvency.total_accounted) / 1e7).toFixed(4)} XLM accounted | drift=${drift} stroops (${solvency.is_solvent && drift === 0n ? "OK" : "ALERT!"})`);
  console.log(`  2. NUMS Q-Day Canary  : qday_active=${qday.qday_active} | bounty=${(Number(qday.bounty_balance) / 1e7).toFixed(2)} XLM | canary=${manifest.numsCanary.stellarAddress}`);
  console.log(`  3. Breach Honeypot    : #9999 tripped=${hp9999?.tripped} | trips=${hp9999?.trip_count ?? 0} | hot_session_revoked=${sess9999?.revoked ?? "none"}`);
  console.log(`  4. 1,024-Leaf Merkle  : batch=#1 claimed=${merkle1.claimed_count}/${merkle1.leaf_count} | remaining=${(Number(merkle1.remaining_amount) / 1e7).toFixed(4)} XLM | 3.23 B/recipient`);
  console.log(`  5. Guardian Recovery  : #1001 pending_recovery=${rec1001 ? "VETO ALERT!" : "NONE (CLEAN)"}`);
  if (!solvency.is_solvent || drift !== 0n) process.exit(2);
}

const once = process.argv.includes("--once");
if (once) {
  scanOnce().catch((e) => {
    console.error("Watchtower scan error:", e);
    process.exit(1);
  });
} else {
  setInterval(() => scanOnce().catch(console.error), 15_000);
  scanOnce().catch(console.error);
}
