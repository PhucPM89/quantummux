import { NextRequest, NextResponse } from "next/server";
import {
  Address,
  Contract,
  Networks,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  rpc,
} from "@stellar/stellar-sdk";
import { DEPLOYMENT } from "@/lib/deployment";

export const dynamic = "force-dynamic";

const server = new rpc.Server(DEPLOYMENT.rpcUrl);

async function readOpt(
  account: Awaited<ReturnType<typeof server.getAccount>>,
  contractId: string,
  method: string,
  args: ReturnType<typeof nativeToScVal>[]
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
    return { ok: false as const, error: rpc.Api.isSimulationError(sim) ? sim.error : "Simulation failed" };
  }
  return { ok: true as const, value: scValToNative(sim.result.retval), ledger: sim.latestLedger };
}

export async function GET(req: NextRequest) {
  try {
    const raw = (req.nextUrl.searchParams.get("q") || "").trim();
    if (!raw) {
      return NextResponse.json({ error: "Enter a Sub-Account ID or CAP-84 W... address" }, { status: 400 });
    }

    const qmux = DEPLOYMENT.contracts.quantumMux.contractId;
    const xlm = DEPLOYMENT.xlmSacAddress;
    let subId: bigint;
    let wAddress: string;

    if (raw.toUpperCase().startsWith("W")) {
      const upper = raw.toUpperCase();
      if (!StrKey.isValidMuxedContract(upper)) {
        return NextResponse.json({ error: "Invalid CAP-84 W... StrKey checksum" }, { status: 400 });
      }
      const decoded = Buffer.from(StrKey.decodeMuxedContract(upper));
      const cid = StrKey.encodeContract(decoded.subarray(0, 32));
      if (cid !== qmux) {
        return NextResponse.json(
          { error: `W... address targets contract ${cid}, not QuantumMux v2.2 (${qmux})` },
          { status: 400 }
        );
      }
      subId = decoded.readBigUInt64BE(32);
      wAddress = upper;
    } else if (/^\d+$/.test(raw)) {
      subId = BigInt(raw);
      if (subId <= 0n || subId > 0xffff_ffff_ffff_ffffn) {
        return NextResponse.json({ error: "Sub-Account ID must be between 1 and 2^64 - 1" }, { status: 400 });
      }
      const rawCid = StrKey.decodeContract(qmux);
      const idBuf = Buffer.alloc(8);
      idBuf.writeBigUInt64BE(subId);
      wAddress = StrKey.encodeMuxedContract(Buffer.concat([rawCid, idBuf]));
    } else {
      return NextResponse.json(
        { error: "Provide either an unsigned integer Sub-Account ID or a W... address" },
        { status: 400 }
      );
    }

    const account = await server.getAccount(DEPLOYMENT.deployerAddress);
    const sidScVal = nativeToScVal(subId, { type: "u64" });

    const [subRes, balRes, sessRes, guardRes] = await Promise.all([
      readOpt(account, qmux, "get_sub_account", [sidScVal]),
      readOpt(account, qmux, "get_sub_balance", [sidScVal, Address.fromString(xlm).toScVal()]),
      readOpt(account, qmux, "get_session", [sidScVal]),
      readOpt(account, qmux, "get_guardians", [sidScVal]),
    ]);

    if (!subRes.ok) {
      return NextResponse.json(
        { found: false, subId: subId.toString(), wAddress, error: "Sub-account not registered on-chain yet." },
        { status: 404 }
      );
    }

    const sub = subRes.value;
    const isBit63 = (subId & (1n << 63n)) !== 0n;

    return NextResponse.json({
      found: true,
      ledger: subRes.ledger,
      subId: subId.toString(),
      wAddress,
      namespace: isBit63 ? "self-derived-bit63" : "managed",
      label: sub.label,
      nonce: String(sub.nonce),
      frozen: Boolean(sub.frozen),
      pqPkLength: sub.pq_pk.length,
      pqPkPrefixHex: Buffer.from(sub.pq_pk).subarray(0, 16).toString("hex"),
      totalWithdrawals: Number(sub.total_withdrawals),
      totalInternalTransfers: Number(sub.total_internal_transfers),
      xlmBalanceStroops: balRes.ok ? String(balRes.value) : "0",
      session:
        sessRes.ok && sessRes.value
          ? {
              epoch: String(sessRes.value.epoch ?? "1"),
              spentStroops: String(sessRes.value.spent),
              maxTotalStroops: String(sessRes.value.max_total),
              revoked: Boolean(sessRes.value.revoked),
            }
          : null,
      guardians:
        guardRes.ok && guardRes.value
          ? {
              threshold: Number(guardRes.value.threshold),
              total: guardRes.value.guardian_pk_hashes.length,
              timelockSeconds: Number(guardRes.value.timelock_seconds),
            }
          : null,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lookup failed" },
      { status: 500 }
    );
  }
}
