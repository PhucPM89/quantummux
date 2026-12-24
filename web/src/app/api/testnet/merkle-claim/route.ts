import crypto from "node:crypto";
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
import { DEPLOYMENT, encodeCap84WAddress } from "@/lib/deployment";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const server = new rpc.Server(DEPLOYMENT.rpcUrl);
const READ_DUMMY_ACCOUNT = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
const NETWORK_ID = crypto.createHash("sha256").update(Networks.TESTNET).digest();

function sha256Buf(b: Buffer) {
  return crypto.createHash("sha256").update(b).digest();
}
function u32Be(n: number) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n, 0);
  return b;
}
function u64Be(n: number | bigint) {
  const b = Buffer.alloc(8);
  b.writeBigUInt64BE(BigInt(n), 0);
  return b;
}
function i128Be(n: bigint) {
  const hi = n >> 64n;
  const lo = n & 0xffffffffffffffffn;
  const b = Buffer.alloc(16);
  b.writeBigInt64BE(hi, 0);
  b.writeBigUInt64BE(lo, 8);
  return b;
}
function lenPrefixed(buf: Uint8Array) {
  return Buffer.concat([u32Be(buf.length), Buffer.from(buf)]);
}

let cachedTree: { contractId: string; root: Buffer; layers: Buffer[][]; recipients: string[] } | null = null;

function getPayrollTree() {
  const cid = DEPLOYMENT.contracts.quantumMux.contractId;
  const pqCid = DEPLOYMENT.contracts.pqAccount.contractId;
  if (cachedTree && cachedTree.contractId === cid) return cachedTree;
  const { batchId, leafCount, leafAmountStroops } = DEPLOYMENT.merklePayroll1024;
  const amt = BigInt(leafAmountStroops);
  const contractXdr = Address.fromString(cid).toScVal().toXDR();
  const recipients: string[] = [];
  const leaves: Buffer[] = [];
  for (let i = 0; i < leafCount; i++) {
    const recipient = encodeCap84WAddress(pqCid, BigInt(i + 1));
    recipients.push(recipient);
    const recipientXdr = Address.fromString(recipient).toScVal().toXDR();
    const payload = Buffer.concat([
      Buffer.from([0x00]),
      Buffer.from("QMUX:V3:MERKLE_LEAF:", "utf8"),
      NETWORK_ID,
      lenPrefixed(contractXdr),
      u64Be(batchId),
      u32Be(i),
      lenPrefixed(recipientXdr),
      i128Be(amt),
    ]);
    leaves.push(sha256Buf(payload));
  }
  const layers: Buffer[][] = [leaves];
  let cur = leaves;
  while (cur.length > 1) {
    const next: Buffer[] = [];
    for (let i = 0; i < cur.length; i += 2) {
      const left = cur[i];
      const right = cur[i + 1] ?? cur[i];
      next.push(sha256Buf(Buffer.concat([Buffer.from([0x01]), left, right])));
    }
    layers.push(next);
    cur = next;
  }
  cachedTree = { contractId: cid, root: cur[0], layers, recipients };
  return cachedTree;
}

function getProofForLeaf(leafIndex: number): Buffer[] {
  const { layers } = getPayrollTree();
  const proof: Buffer[] = [];
  let idx = leafIndex;
  for (let d = 0; d < layers.length - 1; d++) {
    proof.push(layers[d][idx ^ 1]);
    idx >>= 1;
  }
  return proof;
}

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

export async function GET(req: NextRequest) {
  try {
    const leafParam = Number(req.nextUrl.searchParams.get("leaf") ?? "1");
    const leafIndex = Number.isInteger(leafParam) && leafParam >= 0 && leafParam < DEPLOYMENT.merklePayroll1024.leafCount ? leafParam : 1;
    const cid = DEPLOYMENT.contracts.quantumMux.contractId;
    const batchId = BigInt(DEPLOYMENT.merklePayroll1024.batchId);
    const tree = getPayrollTree();
    const proof = getProofForLeaf(leafIndex);

    const [batch, claimed] = await Promise.all([
      simRead(cid, "get_merkle_batch", [nativeToScVal(batchId, { type: "u64" })]),
      simRead(cid, "is_merkle_leaf_claimed", [
        nativeToScVal(batchId, { type: "u64" }),
        nativeToScVal(leafIndex, { type: "u32" }),
      ]),
    ]);

    return NextResponse.json({
      batchId: Number(batchId),
      merkleRootHex: Buffer.from(batch.merkle_root).toString("hex"),
      totalAmountStroops: String(batch.total_amount),
      remainingAmountStroops: String(batch.remaining_amount),
      leafCount: Number(batch.leaf_count),
      claimedCount: Number(batch.claimed_count),
      leafIndex,
      recipient: tree.recipients[leafIndex],
      leafAmountStroops: DEPLOYMENT.merklePayroll1024.leafAmountStroops,
      isClaimed: Boolean(claimed),
      proofDepth: proof.length,
      proofBytes: proof.length * 32,
      proofHex: proof.map((p) => p.toString("hex")),
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Merkle read failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const relayerSecret = process.env.TESTNET_RELAYER_SECRET?.trim();
  if (!relayerSecret || !StrKey.isValidEd25519SecretSeed(relayerSecret)) {
    return NextResponse.json({ error: "Testnet relayer not configured" }, { status: 503 });
  }
  try {
    const body = (await req.json().catch(() => ({}))) as { leafIndex?: number };
    const leafIndex = Number(body.leafIndex);
    if (!Number.isInteger(leafIndex) || leafIndex < 0 || leafIndex >= DEPLOYMENT.merklePayroll1024.leafCount) {
      return NextResponse.json({ error: "leafIndex must be an integer between 0 and 1023" }, { status: 400 });
    }

    const cid = DEPLOYMENT.contracts.quantumMux.contractId;
    const batchId = BigInt(DEPLOYMENT.merklePayroll1024.batchId);
    const amount = BigInt(DEPLOYMENT.merklePayroll1024.leafAmountStroops);
    const tree = getPayrollTree();
    const recipient = tree.recipients[leafIndex];
    const proof = getProofForLeaf(leafIndex);
    const relayer = Keypair.fromSecret(relayerSecret);

    const account = await server.getAccount(relayer.publicKey());
    const contract = new Contract(cid);
    const tx = new TransactionBuilder(account, { fee: "2000000", networkPassphrase: Networks.TESTNET })
      .addOperation(
        contract.call(
          "claim_pq_merkle_leaf",
          nativeToScVal(batchId, { type: "u64" }),
          nativeToScVal(leafIndex, { type: "u32" }),
          Address.fromString(recipient).toScVal(),
          nativeToScVal(amount, { type: "i128" }),
          xdr.ScVal.scvVec(proof.map((p) => xdr.ScVal.scvBytes(p)))
        )
      )
      .setTimeout(90)
      .build();

    const sim = await server.simulateTransaction(tx);
    if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) {
      return NextResponse.json({
        claimed: false,
        rejectedOnChain: true,
        leafIndex,
        rpcError: rpc.Api.isSimulationError(sim) ? sim.error.slice(0, 260) : "Claim simulation failed",
      });
    }

    const prepared = rpc.assembleTransaction(tx, sim).build();
    prepared.sign(relayer);
    const sent = await server.sendTransaction(prepared);
    if (sent.status === "ERROR") throw new Error(`sendTransaction error: ${JSON.stringify(sent.errorResult)}`);
    let result;
    for (let i = 0; i < 35; i++) {
      await new Promise((r) => setTimeout(r, 1400));
      result = await server.getTransaction(sent.hash);
      if (result.status !== "NOT_FOUND") break;
    }
    if (!result || result.status !== "SUCCESS") throw new Error(`TX failed: ${result?.status ?? "TIMEOUT"}`);

    const batch = await simRead(cid, "get_merkle_batch", [nativeToScVal(batchId, { type: "u64" })]);
    return NextResponse.json({
      claimed: true,
      leafIndex,
      recipient,
      amountStroops: amount.toString(),
      proofBytes: proof.length * 32,
      mlDsaSignaturesUsedOnClaim: 0,
      txHash: sent.hash,
      ledger: result.ledger,
      explorerUrl: `https://stellar.expert/explorer/testnet/tx/${sent.hash}`,
      claimedCount: Number(batch.claimed_count),
      remainingAmountStroops: String(batch.remaining_amount),
    });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Merkle claim failed" }, { status: 500 });
  }
}
