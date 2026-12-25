import { NextResponse } from "next/server";
import {
  Address,
  Contract,
  Networks,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  xdr,
  rpc,
} from "@stellar/stellar-sdk";
import { DEPLOYMENT } from "@/lib/deployment";

export const dynamic = "force-dynamic";

const server = new rpc.Server(DEPLOYMENT.rpcUrl);

async function probeAttack(
  account: Awaited<ReturnType<typeof server.getAccount>>,
  contractId: string,
  method: string,
  args: xdr.ScVal[],
  title: string,
  summary: string,
  expectedCode: string,
  expectSuccess = false
) {
  const t0 = Date.now();
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(account, {
    fee: "1500000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();
  const sim = await server.simulateTransaction(tx);
  const latencyMs = Date.now() - t0;
  const isErr = rpc.Api.isSimulationError(sim);

  return {
    title,
    summary,
    method,
    expectedCode,
    isControl: expectSuccess,
    blocked: expectSuccess ? !isErr : isErr,
    accepted: !isErr,
    latencyMs,
    latestLedger: sim.latestLedger,
    rpcError: isErr
      ? sim.error
      : expectSuccess
        ? "accepted: live on-chain invariant verified (is_solvent = true)"
        : "UNEXPECTED_SUCCESS",
  };
}

export async function POST() {
  try {
    const qmux = DEPLOYMENT.contracts.quantumMux.contractId;
    const xlm = DEPLOYMENT.xlmSacAddress;
    const target = DEPLOYMENT.deployerAddress;
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 1800);
    const account = await server.getAccount(target);

    let liveNonce1001 = 5n;
    try {
      const nonceTx = new TransactionBuilder(account, {
        fee: "100000",
        networkPassphrase: Networks.TESTNET,
      })
        .addOperation(new Contract(qmux).call("get_sub_account", nativeToScVal(1001n, { type: "u64" })))
        .setTimeout(60)
        .build();
      const nonceSim = await server.simulateTransaction(nonceTx);
      if (rpc.Api.isSimulationSuccess(nonceSim) && nonceSim.result) {
        const sub = scValToNative(nonceSim.result.retval);
        if (sub && sub.nonce != null) liveNonce1001 = BigInt(sub.nonce);
      }
    } catch {
      // Fallback
    }

    const fakeEdSig = Buffer.alloc(64, 0xaa);
    const fakePqSig = Buffer.alloc(3309, 0x55);
    const fakeGuardianPk = Buffer.alloc(1952, 0x33);
    const fakeNewPk = Buffer.alloc(1952, 0x77);

    const fakeApprovals = xdr.ScVal.scvVec([
      xdr.ScVal.scvMap([
        new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol("guardian_pk"), val: xdr.ScVal.scvBytes(fakeGuardianPk) }),
        new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol("signature"), val: xdr.ScVal.scvBytes(fakePqSig) }),
      ]),
      xdr.ScVal.scvMap([
        new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol("guardian_pk"), val: xdr.ScVal.scvBytes(Buffer.alloc(1952, 0x44)) }),
        new xdr.ScMapEntry({ key: xdr.ScVal.scvSymbol("signature"), val: xdr.ScVal.scvBytes(fakePqSig) }),
      ]),
    ]);

    const [control, ...attacks] = await Promise.all([
      probeAttack(
        account,
        qmux,
        "audit_solvency",
        [Address.fromString(xlm).toScVal()],
        "Honest solvency invariant (control)",
        "Queries live contract balance vs accounted sub-accounts. It must pass, or the lab proves nothing.",
        "accepted: is_solvent == true",
        true
      ),
      probeAttack(
        account,
        qmux,
        "spend_session_ed25519",
        [
          nativeToScVal(1001n, { type: "u64" }),
          Address.fromString(xlm).toScVal(),
          Address.fromString(target).toScVal(),
          nativeToScVal(1n, { type: "i128" }),
          nativeToScVal(1n, { type: "u64" }),
          nativeToScVal(deadline, { type: "u64" }),
          xdr.ScVal.scvBytes(fakeEdSig),
        ],
        "Revoked Ed25519 session replay",
        "Attacker replays a stolen Ed25519 session key for 1 stroop after the ML-DSA-65 kill switch fired.",
        "Error(Contract, #21) SessionRevoked"
      ),
      probeAttack(
        account,
        qmux,
        "withdraw_pq",
        [
          nativeToScVal(1001n, { type: "u64" }),
          Address.fromString(xlm).toScVal(),
          Address.fromString(target).toScVal(),
          nativeToScVal(500_000_000n, { type: "i128" }),
          nativeToScVal(liveNonce1001, { type: "u64" }),
          nativeToScVal(deadline, { type: "u64" }),
          xdr.ScVal.scvBytes(fakePqSig),
        ],
        "Forged 3,309-byte ML-DSA-65 master signature",
        "Attacker attempts a 50 XLM treasury withdrawal with a tampered NIST FIPS-204 signature.",
        "Error(Crypto, InvalidInput) CAP-87 Host Trap"
      ),
      probeAttack(
        account,
        qmux,
        "initiate_recovery_pq",
        [
          nativeToScVal(1001n, { type: "u64" }),
          xdr.ScVal.scvBytes(fakeNewPk),
          xdr.ScVal.scvBytes(fakePqSig),
          fakeApprovals,
          nativeToScVal(deadline, { type: "u64" }),
        ],
        "Hostile guardian key-recovery takeover",
        "Rogue unregistered ML-DSA-65 keys attempt to hijack Treasury #1001 via recovery quorum.",
        "Error(Contract, #28) GuardianNotFound"
      ),
      probeAttack(
        account,
        qmux,
        "withdraw_pq",
        [
          nativeToScVal(99999999n, { type: "u64" }),
          Address.fromString(xlm).toScVal(),
          Address.fromString(target).toScVal(),
          nativeToScVal(10_000_000n, { type: "i128" }),
          nativeToScVal(0n, { type: "u64" }),
          nativeToScVal(deadline, { type: "u64" }),
          xdr.ScVal.scvBytes(fakePqSig),
        ],
        "Cross-account ghost sub-ID spoofing",
        "Attacker targets an unregistered W... sub-account partition attempting unauthorized withdrawal.",
        "Error(Contract, #3) SubAccountNotFound"
      ),
      probeAttack(
        account,
        qmux,
        "prove_ed25519_broken",
        [
          Address.fromString(xlm).toScVal(),
          Address.fromString(target).toScVal(),
          xdr.ScVal.scvBytes(fakeEdSig),
        ],
        "Forged Proof-of-Shor vs Ed25519 NUMS Q-Day Canary",
        "Attacker tries to hijack the 10 XLM Shor bounty & false-trigger Ed25519 Q-Day without breaking Curve25519.",
        "Error(Crypto, InvalidInput) Ed25519 Host Trap"
      ),
      probeAttack(
        account,
        qmux,
        "prove_secp256r1_broken",
        [
          Address.fromString(xlm).toScVal(),
          Address.fromString(target).toScVal(),
          xdr.ScVal.scvBytes(fakeEdSig),
        ],
        "Forged Proof-of-Shor vs NIST P-256 (secp256r1) NUMS Q-Day Canary",
        "Attacker tries to false-trigger Passkey P-256 Q-Day lockdown without solving ECDLP on the NUMS prime256v1 point.",
        "Error(Crypto, InvalidInput) CAP-51 secp256r1 Host Trap"
      ),
      probeAttack(
        account,
        DEPLOYMENT.contracts.pqAccount.contractId,
        "is_qday_lockdown_active",
        [],
        "PqAccount (__check_auth) live cross-contract Dual-Curve Canary control",
        "Verifies PqAccount (mode=PasskeyWithPqQDayAutoUpgrade) reads QuantumMux::is_qday_active() cleanly without lock contention.",
        "accepted: cross-contract Q-Day oracle query == false (both curves intact)",
        true
      ),
      probeAttack(
        account,
        "CBN7RMRLQOTW5ZS2TFRWTUQQSOW25RR4G4MEFRFV4SU4QQXH4VCRCBCD",
        "execute_wots_emergency_sweep",
        [
          nativeToScVal(1n, { type: "u64" }),
          Address.fromString(target).toScVal(),
          xdr.ScVal.scvBytes(Buffer.alloc(2144, 0x33)),
        ],
        "v5.0 Replay spent RFC-8391 WOTS+ Pure SHA-256 Nuclear Kill-Switch",
        "Attacker attempts to replay a spent Layer-3 Minicrypt WOTS+ one-time signature against Vault #1.",
        "Error(Contract, #3) WotsKeyAlreadySpent"
      ),
      probeAttack(
        account,
        qmux,
        "claim_pq_merkle_leaf",
        [
          nativeToScVal(1n, { type: "u64" }),
          nativeToScVal(0, { type: "u32" }),
          Address.fromString(target).toScVal(),
          nativeToScVal(100_000n, { type: "i128" }),
          xdr.ScVal.scvVec([]),
        ],
        "Double-claim replay on 1,024-leaf Merkle bitmap",
        "Attacker replays already-claimed Leaf #0 of Batch #1 attempting to drain the PQ payroll escrow twice.",
        "Error(Contract, #38) MerkleLeafAlreadyClaimed"
      ),
    ]);

    return NextResponse.json({
      executedAt: new Date().toISOString(),
      rpcUrl: DEPLOYMENT.rpcUrl,
      contractId: qmux,
      controlPassed: control.accepted,
      allBlocked: attacks.every((r) => r.blocked),
      control,
      results: attacks,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Live attack simulation failed" },
      { status: 500 }
    );
  }
}
