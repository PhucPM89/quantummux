import { NextResponse } from "next/server";
import {
  Address,
  Contract,
  Networks,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  rpc,
} from "@stellar/stellar-sdk";
import { DEPLOYMENT } from "@/lib/deployment";

export const dynamic = "force-dynamic";

const server = new rpc.Server(DEPLOYMENT.rpcUrl);
const STATE_CACHE_TTL_MS = 5_000;
let cachedStatePayload: { expiresAt: number; data: Record<string, unknown> } | null = null;

async function readContract(
  account: Awaited<ReturnType<typeof server.getAccount>>,
  contractId: string,
  method: string,
  args: ReturnType<typeof nativeToScVal>[] = []
) {
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(account, {
    fee: "100000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) {
    throw new Error(
      `${method}: ${rpc.Api.isSimulationError(sim) ? sim.error : "Missing simulation result"}`
    );
  }
  return scValToNative(sim.result.retval);
}

export async function GET() {
  if (cachedStatePayload && Date.now() < cachedStatePayload.expiresAt) {
    return NextResponse.json(cachedStatePayload.data, {
      headers: { "Cache-Control": "no-store" },
    });
  }
  try {
    const qmux = DEPLOYMENT.contracts.quantumMux.contractId;
    const pqAcct = DEPLOYMENT.contracts.pqAccount.contractId;
    const xlm = DEPLOYMENT.xlmSacAddress;
    const account = await server.getAccount(DEPLOYMENT.deployerAddress);

    const minicryptArk = "CBN7RMRLQOTW5ZS2TFRWTUQQSOW25RR4G4MEFRFV4SU4QQXH4VCRCBCD";
    const [solvency, stats, session1001, guardians1001, pqState, qdayStatus, pqLockdownActive, arkStats, ...subResults] = await Promise.all([
      readContract(account, qmux, "audit_solvency", [Address.fromString(xlm).toScVal()]),
      readContract(account, qmux, "get_vault_stats"),
      readContract(account, qmux, "get_session", [nativeToScVal(1001n, { type: "u64" })]),
      readContract(account, qmux, "get_guardians", [nativeToScVal(1001n, { type: "u64" })]),
      readContract(account, pqAcct, "get_state"),
      readContract(account, qmux, "get_qday_status", [Address.fromString(xlm).toScVal()]).catch(() => null),
      readContract(account, pqAcct, "is_qday_lockdown_active").catch(() => false),
      readContract(account, minicryptArk, "get_stats").catch(() => null),
      ...DEPLOYMENT.subAccounts.map(async (sub) => {
        const sid = BigInt(sub.subId);
        const [onChain, bal] = await Promise.all([
          readContract(account, qmux, "get_sub_account", [nativeToScVal(sid, { type: "u64" })]),
          readContract(account, qmux, "get_sub_balance", [
            nativeToScVal(sid, { type: "u64" }),
            Address.fromString(xlm).toScVal(),
          ]),
        ]);
        return {
          ...sub,
          xlmBalanceStroops: bal.toString(),
          nonce: onChain.nonce.toString(),
          frozen: Boolean(onChain.frozen),
          totalWithdrawals: Number(onChain.total_withdrawals),
          totalInternalTransfers: Number(onChain.total_internal_transfers),
        };
      }),
    ]);

    const payload = {
      live: true,
      fetchedAt: new Date().toISOString(),
      solvency: {
        isSolvent: Boolean(solvency.is_solvent),
        liveBalanceStroops: solvency.live_balance.toString(),
        totalAccountedStroops: solvency.total_accounted.toString(),
        unattributedStroops: solvency.unattributed_direct_deposits.toString(),
        ledgerSequence: Number(solvency.ledger_sequence),
        ledgerTimestamp: solvency.ledger_timestamp.toString(),
      },
      vaultStats: {
        subAccountCount: stats.sub_account_count.toString(),
        adminNonce: stats.admin_nonce.toString(),
        totalPqVerifications: stats.total_pq_verifications.toString(),
        totalMuxedDeposits: stats.total_muxed_deposits.toString(),
        totalInternalClearings: stats.total_internal_clearings.toString(),
        totalSessionSpends: stats.total_session_spends.toString(),
      },
      session1001: session1001
        ? {
            ed25519PkHex: Buffer.from(session1001.ed25519_pk).toString("hex"),
            maxPerTxStroops: session1001.max_per_tx.toString(),
            maxTotalStroops: session1001.max_total.toString(),
            spentStroops: session1001.spent.toString(),
            nonce: session1001.nonce.toString(),
            expiresAt: session1001.expires_at.toString(),
            revoked: Boolean(session1001.revoked),
          }
        : null,
      guardians1001: guardians1001
        ? {
            threshold: Number(guardians1001.threshold),
            totalGuardians: guardians1001.guardian_pk_hashes.length,
            timelockSeconds: Number(guardians1001.timelock_seconds),
            guardianHashPrefixes: guardians1001.guardian_pk_hashes.map((b: Uint8Array) =>
              Buffer.from(b).subarray(0, 12).toString("hex")
            ),
          }
        : null,
      dualCurveQDay: qdayStatus
        ? {
            ed25519Broken: Boolean(qdayStatus.qday_active),
            p256Broken: Boolean(qdayStatus.p256_qday_active),
            anyCurveBroken: Boolean(qdayStatus.any_curve_broken),
            ed25519TriggeredLedger: Number(qdayStatus.triggered_ledger || 0),
            p256TriggeredLedger: Number(qdayStatus.p256_triggered_ledger || 0),
            ed25519CanaryHex: Buffer.from(qdayStatus.canary_pk).toString("hex"),
            p256CanaryHex: Buffer.from(qdayStatus.p256_canary_pk).toString("hex"),
            bountyStroops: qdayStatus.bounty_balance.toString(),
          }
        : null,
      pqAccountState: {
        mode:
          pqState.mode === 2
            ? "PasskeyWithPqQDayAutoUpgrade"
            : pqState.mode === 1
              ? "HybridEd25519AndPq"
              : "PqOnly",
        allowContractDeploy: Boolean(pqState.allow_contract_deploy),
        frozen: Boolean(pqState.frozen),
        pqPkLength: pqState.pq_pk.length,
        pqPkPrefixHex: Buffer.from(pqState.pq_pk).subarray(0, 16).toString("hex"),
        ed25519PkHex: pqState.ed25519_pk
          ? Buffer.from(pqState.ed25519_pk).toString("hex")
          : null,
        hasPasskeyP256: Boolean(pqState.passkey_p256_pk),
        qdayCanaryContract: pqState.qday_canary_contract ? String(pqState.qday_canary_contract) : null,
        qdayLockdownActive: Boolean(pqLockdownActive),
      },
      minicryptArkV5: arkStats
        ? {
            contractId: minicryptArk,
            vaultCount: Number(arkStats.vault_count || 0),
            wotsVerifications: Number(arkStats.wots_verifications || 0),
            wotsSweepsExecuted: Number(arkStats.wots_sweeps_executed || 0),
            seedRescuesExecuted: Number(arkStats.seed_rescues_executed || 0),
            totalRescuedXlm: Number(arkStats.total_rescued_stroops || 0) / 1e7,
          }
        : null,
      subAccounts: subResults,
    };
    cachedStatePayload = { expiresAt: Date.now() + STATE_CACHE_TTL_MS, data: payload };
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (err) {
    return NextResponse.json(
      {
        live: false,
        error: err instanceof Error ? err.message : "Failed to query Stellar Testnet RPC",
      },
      { status: 500 }
    );
  }
}
