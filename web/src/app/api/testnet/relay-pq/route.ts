import { NextRequest, NextResponse } from "next/server";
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
import { DEPLOYMENT } from "@/lib/deployment";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const server = new rpc.Server(DEPLOYMENT.rpcUrl);
const DRIP_STROOPS = 10_000_000n; // 1.00 XLM Testnet drip per judge vault
const WITHDRAW_STROOPS = 5_000_000n; // 0.50 XLM live ML-DSA-65 withdrawal demo

// Sliding-window abuse protection so the free Testnet relayer stays live 24/7 through judging day
const WINDOW_MS = 60 * 60 * 1000;
const MAX_MINTS_PER_IP = 5;
const MAX_MINTS_GLOBAL = 30;
const ipHits = new Map<string, number[]>();
let globalHits: number[] = [];

function checkMintRateLimit(ip: string): string | null {
  const now = Date.now();
  globalHits = globalHits.filter((t) => now - t < WINDOW_MS);
  if (globalHits.length >= MAX_MINTS_GLOBAL) {
    return "Global Testnet relayer hourly mint cap reached. Please try again shortly or use instant RPC Simulation.";
  }
  const prev = (ipHits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (prev.length >= MAX_MINTS_PER_IP) {
    return `Rate limit reached (${MAX_MINTS_PER_IP} live Testnet vault mints/hour per IP). Instant RPC Simulation remains unlimited.`;
  }
  prev.push(now);
  ipHits.set(ip, prev);
  globalHits.push(now);
  return null;
}

async function ensureRelayerFunded(relayerPub: string) {
  try {
    const resp = await fetch(`https://horizon-testnet.stellar.org/accounts/${relayerPub}`);
    if (!resp.ok) return;
    const data = await resp.json();
    const native = (data.balances ?? []).find((b: { asset_type: string }) => b.asset_type === "native");
    const bal = native ? Number(native.balance) : 0;
    if (bal < 50) {
      // Auto top-up via official Stellar Testnet Friendbot if balance drops below 50 XLM
      await fetch(`https://friendbot.stellar.org?addr=${encodeURIComponent(relayerPub)}`);
    }
  } catch {
    // Non-fatal: proceed with transaction attempt
  }
}

async function submitAndWait(
  relayer: Keypair,
  contractId: string,
  method: string,
  args: xdr.ScVal[]
) {
  const account = await server.getAccount(relayer.publicKey());
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(account, {
    fee: "2000000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(90)
    .build();

  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) {
    throw new Error(
      rpc.Api.isSimulationError(sim) ? sim.error : `Simulation failed for ${method}`
    );
  }

  const prepared = rpc.assembleTransaction(tx, sim).build();
  prepared.sign(relayer);

  const sent = await server.sendTransaction(prepared);
  if (sent.status === "ERROR") {
    throw new Error(`sendTransaction ERROR: ${JSON.stringify(sent.errorResult)}`);
  }

  let res;
  for (let i = 0; i < 35; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    res = await server.getTransaction(sent.hash);
    if (res.status !== "NOT_FOUND") break;
  }
  if (!res || res.status !== "SUCCESS") {
    throw new Error(`TX ${sent.hash} did not succeed: ${res?.status ?? "TIMEOUT"}`);
  }

  return {
    hash: sent.hash,
    ledger: res.ledger,
    minResourceFeeStroops: sim.minResourceFee,
    explorerUrl: `https://stellar.expert/explorer/testnet/tx/${sent.hash}`,
    retval: res.returnValue ? scValToNative(res.returnValue) : null,
  };
}

export async function POST(req: NextRequest) {
  const relayerSecret = process.env.TESTNET_RELAYER_SECRET?.trim();
  if (!relayerSecret || !StrKey.isValidEd25519SecretSeed(relayerSecret)) {
    return NextResponse.json(
      { error: "Testnet gasless relayer is not configured on this environment." },
      { status: 503 }
    );
  }

  try {
    const relayer = Keypair.fromSecret(relayerSecret);
    const qmux = DEPLOYMENT.contracts.quantumMux.contractId;
    const xlm = DEPLOYMENT.xlmSacAddress;
    const body = await req.json();

    if (body.action === "mint_and_fund") {
      const clientIp =
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        req.headers.get("x-real-ip") ||
        "unknown";
      const limitErr = checkMintRateLimit(clientIp);
      if (limitErr) {
        return NextResponse.json({ error: limitErr }, { status: 429 });
      }
      await ensureRelayerFunded(relayer.publicKey());

      const { label, pqPkHex, popSigHex } = body as {
        label: string;
        pqPkHex: string;
        popSigHex: string;
      };
      if (!pqPkHex || pqPkHex.length !== 1952 * 2) {
        return NextResponse.json({ error: "Invalid ML-DSA-65 public key length" }, { status: 400 });
      }
      if (!popSigHex || popSigHex.length !== 3309 * 2) {
        return NextResponse.json({ error: "Invalid ML-DSA-65 signature length" }, { status: 400 });
      }
      const cleanLabel = (label || "Judge Live PQ Vault").trim().slice(0, 64);
      const pqPkBuf = Buffer.from(pqPkHex, "hex");
      const popSigBuf = Buffer.from(popSigHex, "hex");

      // 1. LIVE ON-CHAIN register_self_pq using judge's browser ML-DSA-65 Proof-of-Possession!
      const regTx = await submitAndWait(relayer, qmux, "register_self_pq", [
        nativeToScVal(cleanLabel, { type: "string" }),
        xdr.ScVal.scvBytes(pqPkBuf),
        xdr.ScVal.scvBytes(popSigBuf),
      ]);
      const subId = BigInt(regTx.retval.sub_id);

      const rawCid = StrKey.decodeContract(qmux);
      const idBuf = Buffer.alloc(8);
      idBuf.writeBigUInt64BE(subId);
      const wAddress = StrKey.encodeMuxedContract(Buffer.concat([rawCid, idBuf]));

      // 2. LIVE ON-CHAIN CAP-84 W... deposit_muxed of 1.00 Testnet XLM!
      const depTx = await submitAndWait(relayer, qmux, "deposit_muxed", [
        Address.fromString(relayer.publicKey()).toScVal(),
        Address.fromString(wAddress).toScVal(),
        Address.fromString(xlm).toScVal(),
        nativeToScVal(DRIP_STROOPS, { type: "i128" }),
      ]);

      // 3. Prepare canonical withdrawal payload (0.50 XLM back to relayer pool) for judge to sign in-browser!
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 1800);
      const account = await server.getAccount(relayer.publicKey());
      const contract = new Contract(qmux);
      const prevTx = new TransactionBuilder(account, {
        fee: "100000",
        networkPassphrase: Networks.TESTNET,
      })
        .addOperation(
          contract.call(
            "preview_withdraw_message",
            nativeToScVal(subId, { type: "u64" }),
            Address.fromString(xlm).toScVal(),
            Address.fromString(relayer.publicKey()).toScVal(),
            nativeToScVal(WITHDRAW_STROOPS, { type: "i128" }),
            nativeToScVal(0n, { type: "u64" }),
            nativeToScVal(deadline, { type: "u64" })
          )
        )
        .setTimeout(60)
        .build();
      const prevSim = await server.simulateTransaction(prevTx);
      if (!rpc.Api.isSimulationSuccess(prevSim) || !prevSim.result) {
        throw new Error("Failed to build canonical withdrawal payload");
      }
      const withdrawPayloadHex = Buffer.from(scValToNative(prevSim.result.retval)).toString("hex");

      return NextResponse.json({
        subId: subId.toString(),
        wAddress,
        label: cleanLabel,
        registerTx: {
          hash: regTx.hash,
          ledger: regTx.ledger,
          minResourceFeeStroops: String(regTx.minResourceFeeStroops),
          explorerUrl: regTx.explorerUrl,
        },
        depositTx: {
          hash: depTx.hash,
          ledger: depTx.ledger,
          minResourceFeeStroops: String(depTx.minResourceFeeStroops),
          explorerUrl: depTx.explorerUrl,
        },
        withdrawPrep: {
          to: relayer.publicKey(),
          amountStroops: WITHDRAW_STROOPS.toString(),
          nonce: "0",
          deadline: deadline.toString(),
          payloadHex: withdrawPayloadHex,
        },
      });
    }

    if (body.action === "withdraw_live") {
      const { subId, deadline, pqSigHex } = body as {
        subId: string;
        deadline: string;
        pqSigHex: string;
      };
      if (!pqSigHex || pqSigHex.length !== 3309 * 2) {
        return NextResponse.json({ error: "Invalid ML-DSA-65 signature length" }, { status: 400 });
      }
      const wdTx = await submitAndWait(relayer, qmux, "withdraw_pq", [
        nativeToScVal(BigInt(subId), { type: "u64" }),
        Address.fromString(xlm).toScVal(),
        Address.fromString(relayer.publicKey()).toScVal(),
        nativeToScVal(WITHDRAW_STROOPS, { type: "i128" }),
        nativeToScVal(0n, { type: "u64" }),
        nativeToScVal(BigInt(deadline), { type: "u64" }),
        xdr.ScVal.scvBytes(Buffer.from(pqSigHex, "hex")),
      ]);

      return NextResponse.json({
        withdrawTx: {
          hash: wdTx.hash,
          ledger: wdTx.ledger,
          minResourceFeeStroops: String(wdTx.minResourceFeeStroops),
          explorerUrl: wdTx.explorerUrl,
        },
        remainingBalanceStroops: wdTx.retval != null ? String(wdTx.retval) : "5000000",
      });
    }

    return NextResponse.json({ error: "Unsupported relay action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Testnet relay failed" },
      { status: 500 }
    );
  }
}
