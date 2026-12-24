import { NextRequest, NextResponse } from "next/server";
import { StrKey } from "@stellar/stellar-sdk";

export const dynamic = "force-dynamic";

const HORIZON_MAINNET = "https://horizon.stellar.org";
const SOROBAN_MAINNET = "https://mainnet.sorobanrpc.com";

const FLAGSHIP_MAINNET_ACCOUNTS = [
  {
    name: "SDF Enterprise Fund",
    category: "Foundation Treasury",
    address: "GDUY7J7A33TQWOSOQGDO776GGLM3UQERL4J3SPT56F6YS4ID7MLDERI4",
  },
  {
    name: "Circle USDC Issuer",
    category: "Stablecoin Issuer",
    address: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
  },
  {
    name: "Binance Stellar Hot",
    category: "CEX Hot Wallet",
    address: "GABFQIK63R2NETJM7T673EAMZN4RJLLGP3OFUEJU5SZVTGWUKULZJNL6",
  },
  {
    name: "Coinbase Stellar Hot",
    category: "CEX Hot Wallet",
    address: "GDQP2KPQGKIHYJGXNUIYOMHARUARCA7DJT5FO2FFOOKY3B2WSQHG4W37",
  },
] as const;

async function fetchMainnetRpc(method: string) {
  try {
    const res = await fetch(SOROBAN_MAINNET, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method }),
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;
    const j = await res.json();
    return j.result ?? null;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const address = (req.nextUrl.searchParams.get("address") ?? "").trim().toUpperCase();
  if (!address || !StrKey.isValidEd25519PublicKey(address)) {
    return NextResponse.json(
      { error: "Provide a valid Stellar Mainnet G... Ed25519 account address." },
      { status: 400 }
    );
  }

  const rawPkBytes = StrKey.decodeEd25519PublicKey(address);
  const rawEd25519PubkeyHex = Buffer.from(rawPkBytes).toString("hex");

  const [acctRes, latestLedger, feeStats] = await Promise.all([
    fetch(`${HORIZON_MAINNET}/accounts/${address}`, {
      headers: { "User-Agent": "QuantumMux-v3-XRay/1.0" },
      signal: AbortSignal.timeout(8000),
    }).catch(() => null),
    fetchMainnetRpc("getLatestLedger"),
    fetchMainnetRpc("getFeeStats"),
  ]);

  let existsOnMainnet = false;
  let xlmBalance = 0;
  let usdcBalance = 0;
  let otherAssetsCount = 0;
  let signersCount = 1;
  let sequence = "0";
  let subentryCount = 0;
  let signerKeys: { key: string; weight: number; type: string }[] = [];

  if (acctRes && acctRes.ok) {
    const d = await acctRes.json();
    existsOnMainnet = true;
    sequence = String(d.sequence ?? "0");
    subentryCount = Number(d.subentry_count ?? 0);
    const balances = Array.isArray(d.balances) ? d.balances : [];
    for (const b of balances) {
      if (b.asset_type === "native") xlmBalance = Number(b.balance ?? 0);
      else if (b.asset_code === "USDC") usdcBalance += Number(b.balance ?? 0);
      else otherAssetsCount += 1;
    }
    const signers = Array.isArray(d.signers) ? d.signers : [];
    signersCount = signers.length;
    signerKeys = signers.slice(0, 8).map((s: { key?: string; weight?: number; type?: string }) => ({
      key: String(s.key ?? ""),
      weight: Number(s.weight ?? 0),
      type: String(s.type ?? "ed25519_public_key"),
    }));
  }

  const isSingleSigner = signersCount <= 1;
  const riskLevel =
    xlmBalance >= 100_000 || usdcBalance >= 100_000 || isSingleSigner ? "CRITICAL" : "HIGH";

  return NextResponse.json({
    network: "Stellar Public Mainnet (Protocol 30)",
    address,
    existsOnMainnet,
    day0PubkeyExposed: true,
    rawEd25519PubkeyHex,
    rawEd25519ByteLength: 32,
    whyExposed:
      "Unlike Bitcoin (P2PKH hash) or Ethereum (Keccak-256 hash), Stellar SEP-23 G... addresses encode the raw 32-byte Ed25519 public key directly — exposed to Shor's algorithm from Day 0 even before a single transaction is signed.",
    xlmBalance,
    usdcBalance,
    otherAssetsCount,
    signersCount,
    signerKeys,
    sequence,
    subentryCount,
    hasPostQuantumProtection: false,
    riskLevel,
    mainnetLedger: latestLedger?.sequence ?? null,
    mainnetProtocolVersion: latestLedger?.protocolVersion ?? 30,
    mainnetMedianInclusionFeeStroops: feeStats?.sorobanInclusionFee?.p50 ?? "100",
    quantumMuxSavings1024Payroll: {
      naiveMlDsaBytes: 1024 * 3309,
      quantumMuxMerkleBytes: 3309,
      bytesPerRecipient: 3.23,
      compressionFactor: 1024,
    },
  });
}
