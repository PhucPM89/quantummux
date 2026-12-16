import { NextResponse } from "next/server";
import {
  Address,
  Contract,
  Networks,
  TransactionBuilder,
  nativeToScVal,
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
  expectedCode: string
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

  return {
    title,
    method,
    expectedCode,
    blocked: rpc.Api.isSimulationError(sim),
    latencyMs,
    latestLedger: sim.latestLedger,
    rpcError: rpc.Api.isSimulationError(sim) ? sim.error : "UNEXPECTED_SUCCESS",
  };
}

export async function POST() {
  try {
    const qmux = DEPLOYMENT.contracts.quantumMux.contractId;
    const xlm = DEPLOYMENT.xlmSacAddress;
    const target = DEPLOYMENT.deployerAddress;
    const deadline = BigInt(Math.floor(Date.now() / 1000) + 1800);
    const account = await server.getAccount(target);

    // Fire 3 REAL live adversarial RPC calls simultaneously against Stellar Testnet #1001!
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

    const results = await Promise.all([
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
        "Attack #1: Stolen Ed25519 Session Key tries 1-stroop spend after ML-DSA-65 Kill Switch",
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
          nativeToScVal(5n, { type: "u64" }),
          nativeToScVal(deadline, { type: "u64" }),
          xdr.ScVal.scvBytes(fakePqSig),
        ],
        "Attack #2: Forged 3,309-byte ML-DSA-65 Master Signature attacks Treasury #1001 (50 XLM)",
        "Error(Crypto, InvalidInput) CAP-87 Host Trap"
      ),
      probeAttack(
        account,
        qmux,
        "initiate_recovery_pq",
        [
          nativeToScVal(1001n, { type: "u64" }),
          xdr.ScVal.scvBytes(fakeNewPk),
          fakeApprovals,
          nativeToScVal(deadline, { type: "u64" }),
        ],
        "Attack #3: Rogue Unregistered ML-DSA-65 Guardians attempt Hostile Key Recovery",
        "Error(Contract, #28) GuardianNotFound"
      ),
    ]);

    return NextResponse.json({
      executedAt: new Date().toISOString(),
      rpcUrl: DEPLOYMENT.rpcUrl,
      contractId: qmux,
      allBlocked: results.every((r) => r.blocked),
      results,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Live attack simulation failed" },
      { status: 500 }
    );
  }
}
