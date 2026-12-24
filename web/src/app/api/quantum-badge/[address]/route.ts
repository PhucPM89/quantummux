import { NextRequest, NextResponse } from "next/server";
import { StrKey } from "@stellar/stellar-sdk";
import { DEPLOYMENT } from "@/lib/deployment";

export const dynamic = "force-dynamic";

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function fmtCompact(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return n.toFixed(0);
}

function renderBadge(left: string, right: string, color: string) {
  const lw = Math.max(92, left.length * 6.8 + 18);
  const rw = Math.max(120, right.length * 6.5 + 22);
  const total = Math.round(lw + rw);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="22" role="img" aria-label="${esc(left)}: ${esc(right)}">
  <rect width="${total}" height="22" rx="4" fill="#0b0d12"/>
  <rect x="${Math.round(lw)}" width="${Math.round(rw)}" height="22" rx="4" fill="${color}"/>
  <rect x="${Math.round(lw)}" width="4" height="22" fill="${color}"/>
  <g font-family="ui-monospace,SFMono-Regular,Menlo,monospace" font-size="11" font-weight="600" fill="#fff">
    <text x="${Math.round(lw / 2)}" y="14.5" text-anchor="middle">${esc(left)}</text>
    <text x="${Math.round(lw + rw / 2)}" y="14.5" text-anchor="middle">${esc(right)}</text>
  </g>
</svg>`;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ address: string }> }
) {
  const { address: raw } = await context.params;
  const addr = (raw ?? "").trim().toUpperCase();
  const xlmHint = req.nextUrl.searchParams.get("xlm");

  let left = "QuantumMux X-Ray";
  let right = "INVALID ADDRESS";
  let color = "#52525b";

  if (
    addr === DEPLOYMENT.contracts.quantumMux.contractId ||
    addr === DEPLOYMENT.contracts.pqAccount.contractId ||
    StrKey.isValidMuxedContract(addr)
  ) {
    left = "QuantumMux v3.0";
    right = "PQ PROTECTED · ML-DSA-65";
    color = "#059669";
  } else if (StrKey.isValidEd25519PublicKey(addr)) {
    let xlmNote = "RAW ED25519";
    if (xlmHint !== null && Number.isFinite(Number(xlmHint)) && Number(xlmHint) > 0) {
      xlmNote = `${fmtCompact(Number(xlmHint))} XLM EXPOSED`;
    } else {
      try {
        const res = await fetch(`https://horizon.stellar.org/accounts/${addr}`, {
          headers: { "User-Agent": "QuantumMux-Badge/3.0" },
          signal: AbortSignal.timeout(5000),
        });
        if (res.ok) {
          const d = await res.json();
          const xlm = Number((d.balances ?? []).find((b: { asset_type?: string }) => b.asset_type === "native")?.balance ?? 0);
          if (xlm > 0) xlmNote = `${fmtCompact(xlm)} XLM EXPOSED`;
        }
      } catch {}
    }
    right = `DAY-0 EXPOSED · ${xlmNote}`;
    color = "#dc2626";
  }

  return new NextResponse(renderBadge(left, right, color), {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=60, s-maxage=60",
    },
  });
}
