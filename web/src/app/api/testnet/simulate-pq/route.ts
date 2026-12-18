import { NextRequest, NextResponse } from "next/server";
import {
  Contract,
  Networks,
  StrKey,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  xdr,
  rpc,
} from "@stellar/stellar-sdk";
import { DEPLOYMENT } from "@/lib/deployment";

export const dynamic = "force-dynamic";

const server = new rpc.Server(DEPLOYMENT.rpcUrl);

const HEX_RE = /^[0-9a-fA-F]+$/;

export async function POST(req: NextRequest) {
  try {
    let body: Record<string, unknown>;
    try {
      const parsed = await req.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json({ error: "Expected JSON object body" }, { status: 400 });
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Malformed JSON request body" }, { status: 400 });
    }
    const { action, label, pqPkHex, popSigHex } = body as {
      action: "preview" | "verify";
      label: unknown;
      pqPkHex: string;
      popSigHex?: string;
    };

    if (typeof pqPkHex !== "string" || pqPkHex.length !== 1952 * 2 || !HEX_RE.test(pqPkHex)) {
      return NextResponse.json(
        { error: "pqPkHex must be exactly 1,952 bytes (3,904 valid hex chars)" },
        { status: 400 }
      );
    }
    const rawLabel = typeof label === "string" ? label.trim() : "";
    const cleanLabel = (rawLabel || "Browser Sovereign PQ").slice(0, 64);
    const pqPkBuf = Buffer.from(pqPkHex, "hex");
    const qmux = DEPLOYMENT.contracts.quantumMux.contractId;
    const contract = new Contract(qmux);
    const account = await server.getAccount(DEPLOYMENT.deployerAddress);

    if (action === "preview") {
      // 1. Ask live Testnet contract for bit-63 derived sub_id
      const deriveTx = new TransactionBuilder(account, {
        fee: "100000",
        networkPassphrase: Networks.TESTNET,
      })
        .addOperation(contract.call("derive_sub_id", xdr.ScVal.scvBytes(pqPkBuf)))
        .setTimeout(60)
        .build();
      const deriveSim = await server.simulateTransaction(deriveTx);
      if (!rpc.Api.isSimulationSuccess(deriveSim) || !deriveSim.result) {
        return NextResponse.json(
          { error: rpc.Api.isSimulationError(deriveSim) ? deriveSim.error : "Missing simulation result" },
          { status: 500 }
        );
      }
      const derivedSubId = BigInt(scValToNative(deriveSim.result.retval));

      // 2. Ask live Testnet contract for canonical domain-separated payload bytes
      const prevTx = new TransactionBuilder(account, {
        fee: "100000",
        networkPassphrase: Networks.TESTNET,
      })
        .addOperation(
          contract.call(
            "preview_register_self_msg",
            nativeToScVal(derivedSubId, { type: "u64" }),
            nativeToScVal(cleanLabel, { type: "string" }),
            xdr.ScVal.scvBytes(pqPkBuf)
          )
        )
        .setTimeout(60)
        .build();
      const prevSim = await server.simulateTransaction(prevTx);
      if (!rpc.Api.isSimulationSuccess(prevSim) || !prevSim.result) {
        return NextResponse.json(
          { error: rpc.Api.isSimulationError(prevSim) ? prevSim.error : "Missing simulation result" },
          { status: 500 }
        );
      }
      const msgBytes = Buffer.from(scValToNative(prevSim.result.retval));

      // Encode canonical CAP-84 W... address
      const rawCid = StrKey.decodeContract(qmux);
      const idBuf = Buffer.alloc(8);
      idBuf.writeBigUInt64BE(derivedSubId);
      const wAddress = StrKey.encodeMuxedContract(Buffer.concat([rawCid, idBuf]));

      return NextResponse.json({
        subId: derivedSubId.toString(),
        wAddress,
        label: cleanLabel,
        payloadHex: msgBytes.toString("hex"),
        payloadLength: msgBytes.length,
        context: "QuantumMux:v1",
      });
    }

    if (action === "verify") {
      if (typeof popSigHex !== "string" || popSigHex.length !== 3309 * 2 || !HEX_RE.test(popSigHex)) {
        return NextResponse.json(
          { error: "popSigHex must be exactly 3,309 bytes (6,618 valid hex chars)" },
          { status: 400 }
        );
      }
      const sigBuf = Buffer.from(popSigHex, "hex");
      const t0 = Date.now();
      const simTx = new TransactionBuilder(account, {
        fee: "2000000",
        networkPassphrase: Networks.TESTNET,
      })
        .addOperation(
          contract.call(
            "register_self_pq",
            nativeToScVal(cleanLabel, { type: "string" }),
            xdr.ScVal.scvBytes(pqPkBuf),
            xdr.ScVal.scvBytes(sigBuf)
          )
        )
        .setTimeout(60)
        .build();
      const sim = await server.simulateTransaction(simTx);
      const rpcLatencyMs = Date.now() - t0;

      if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) {
        return NextResponse.json({
          verified: false,
          rpcLatencyMs,
          rpcError: rpc.Api.isSimulationError(sim) ? sim.error : "Simulation failed without result",
          contractId: qmux,
        });
      }

      const returnedSub = scValToNative(sim.result.retval);
      return NextResponse.json({
        verified: true,
        rpcLatencyMs,
        minResourceFeeStroops: sim.minResourceFee,
        subId: returnedSub.sub_id.toString(),
        label: returnedSub.label,
        contractId: qmux,
        ledgerSequence: sim.latestLedger,
      });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Simulation request failed" },
      { status: 500 }
    );
  }
}
