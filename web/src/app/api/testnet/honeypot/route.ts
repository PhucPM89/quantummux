import { NextRequest, NextResponse } from "next/server";
import {
  Account,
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
const READ_DUMMY_ACCOUNT = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";

async function simRead(contractId: string, method: string, args: xdr.ScVal[] = []) {
  const dummy = new Account(READ_DUMMY_ACCOUNT, "0");
  const contract = new Contract(contractId);
  const tx = new TransactionBuilder(dummy, { fee: "100000", networkPassphrase: Networks.TESTNET })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build();
  const sim = await server.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) {
    throw new Error(rpc.Api.isSimulationError(sim) ? sim.error : `Read ${method} failed`);
  }
  return scValToNative(sim.result.retval);
}

export async function GET() {
  try {
    const cid = DEPLOYMENT.contracts.quantumMux.contractId;
    const xlm = DEPLOYMENT.xlmSacAddress;
    const sub9999 = nativeToScVal(9999n, { type: "u64" });
    const [hp, sess, bal, qday] = await Promise.all([
      simRead(cid, "get_honeypot", [sub9999]),
      simRead(cid, "get_session", [sub9999]),
      simRead(cid, "get_sub_balance", [sub9999, Address.fromString(xlm).toScVal()]),
      simRead(cid, "get_qday_status", [Address.fromString(xlm).toScVal()]),
    ]);
    return NextResponse.json({
      subId: "9999",
      vaultContractId: cid,
      balanceStroops: String(bal ?? "0"),
      honeypot: hp
        ? {
            decoyPkHex: Buffer.from(hp.decoy_pk).toString("hex"),
            tripped: Boolean(hp.tripped),
            tripCount: Number(hp.trip_count ?? 0),
            lastTrippedLedger: Number(hp.last_tripped_ledger ?? 0),
            lastAttackerTag: String(hp.last_attacker_tag ?? ""),
          }
        : null,
      hotSession: sess
        ? {
            revoked: Boolean(sess.revoked),
            epoch: String(sess.epoch ?? "0"),
            maxPerTxStroops: String(sess.max_per_tx ?? "0"),
            maxTotalStroops: String(sess.max_total ?? "0"),
            spentStroops: String(sess.spent ?? "0"),
          }
        : null,
      qdayStatus: {
        canaryPkHex: Buffer.from(qday.canary_pk).toString("hex"),
        qdayActive: Boolean(qday.qday_active),
        triggeredLedger: Number(qday.triggered_ledger ?? 0),
        bountyBalanceStroops: String(qday.bounty_balance ?? "0"),
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed reading honeypot state" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const relayerSecret = process.env.TESTNET_RELAYER_SECRET?.trim();
  if (!relayerSecret || !StrKey.isValidEd25519SecretSeed(relayerSecret)) {
    return NextResponse.json({ error: "Testnet relayer not configured" }, { status: 503 });
  }
  try {
    const body = (await req.json().catch(() => ({}))) as {
      secretKey?: string;
      attackerTag?: string;
    };
    const secretKey = (body.secretKey ?? DEPLOYMENT.liveHoneypot.publicDecoySecretKey).trim();
    if (!StrKey.isValidEd25519SecretSeed(secretKey)) {
      return NextResponse.json({ error: "Invalid Stellar Ed25519 secret seed (must start with S...)" }, { status: 400 });
    }
    const rawTag = (body.attackerTag ?? "judge-browser-heist").trim().slice(0, 32) || "judge-browser-heist";
    const attackerTag = rawTag.replace(/[^a-zA-Z0-9._:-]/g, "-");

    const attackerKp = Keypair.fromSecret(secretKey);
    const relayer = Keypair.fromSecret(relayerSecret);
    const cid = DEPLOYMENT.contracts.quantumMux.contractId;
    const xlm = DEPLOYMENT.xlmSacAddress;
    const sub9999 = nativeToScVal(9999n, { type: "u64" });
    const tagScVal = nativeToScVal(attackerTag, { type: "string" });

    // Read canonical on-chain trap message & sign with the supplied Ed25519 secret key
    const trapMsg = await simRead(cid, "preview_honeypot_trap_msg", [sub9999, tagScVal]);
    const sig = attackerKp.sign(Buffer.from(trapMsg));

    const account = await server.getAccount(relayer.publicKey());
    const contract = new Contract(cid);
    const tx = new TransactionBuilder(account, { fee: "2000000", networkPassphrase: Networks.TESTNET })
      .addOperation(
        contract.call("trigger_honeypot_trap", sub9999, tagScVal, xdr.ScVal.scvBytes(Buffer.from(sig)))
      )
      .setTimeout(90)
      .build();

    const sim = await server.simulateTransaction(tx);
    if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) {
      return NextResponse.json({
        trapped: false,
        rejected: true,
        reason: rpc.Api.isSimulationError(sim)
          ? sim.error.slice(0, 260)
          : "Signature did not match armed decoy public key",
      });
    }

    const prepared = rpc.assembleTransaction(tx, sim).build();
    prepared.sign(relayer);
    const sent = await server.sendTransaction(prepared);
    if (sent.status === "ERROR") {
      throw new Error(`sendTransaction error: ${JSON.stringify(sent.errorResult)}`);
    }
    let result;
    for (let i = 0; i < 35; i++) {
      await new Promise((r) => setTimeout(r, 1400));
      result = await server.getTransaction(sent.hash);
      if (result.status !== "NOT_FOUND") break;
    }
    if (!result || result.status !== "SUCCESS") {
      throw new Error(`Transaction failed: ${result?.status ?? "TIMEOUT"}`);
    }

    const [hp, sess, bal] = await Promise.all([
      simRead(cid, "get_honeypot", [sub9999]),
      simRead(cid, "get_session", [sub9999]),
      simRead(cid, "get_sub_balance", [sub9999, Address.fromString(xlm).toScVal()]),
    ]);

    return NextResponse.json({
      trapped: true,
      txHash: sent.hash,
      ledger: result.ledger,
      explorerUrl: `https://stellar.expert/explorer/testnet/tx/${sent.hash}`,
      attackerTag,
      tripCount: Number(hp?.trip_count ?? 1),
      hotSessionRevoked: Boolean(sess?.revoked ?? true),
      vaultBalanceUntouchedStroops: String(bal ?? "0"),
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Honeypot execution error" },
      { status: 500 }
    );
  }
}
