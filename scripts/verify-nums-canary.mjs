/**
 * Independent Zero-Backdoor Verifier for QuantumMux v3.0 NUMS Proof-of-Shor Canary
 *
 * Recomputes P_nums = 8 * hash_to_curve(SHA-256("QuantumMux:NUMS:ProofOfShorCanary:StellarProtocol30:v1" || 3u32_be))
 * on Curve25519 (Edwards form: -x^2 + y^2 = 1 + d*x^2*y^2 mod 2^255-19), proves prime order l*(8*P) == O,
 * and checks exact equality with the immutable NUMS_QDAY_CANARY_PK embedded in QuantumMux v3.0.
 *
 * Usage: node scripts/verify-nums-canary.mjs
 */
import crypto from "node:crypto";
import { StrKey } from "@stellar/stellar-sdk";

const P = (1n << 255n) - 19n;
const L = (1n << 252n) + 27742317777372353535851937790883648493n;
const EXPECTED_HEX = "7a79bb56de54baf4ccae3e341cb6b65bb440722d7f2359592d82bc42ad8d6a75";
const EXPECTED_G = "GB5HTO2W3ZKLV5GMVY7DIHFWWZN3IQDSFV7SGWKZFWBLYQVNRVVHKLHR";
const SEED = Buffer.from("QuantumMux:NUMS:ProofOfShorCanary:StellarProtocol30:v1", "utf8");

function mod(a, m = P) {
  const r = a % m;
  return r >= 0n ? r : r + m;
}

function modPow(base, exp, m = P) {
  let result = 1n;
  let b = mod(base, m);
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return result;
}

function modInv(a, m = P) {
  return modPow(a, m - 2n, m);
}

const D = mod(-121665n * modInv(121666n));
const I = modPow(2n, (P - 1n) / 4n);

function xRecover(y) {
  const y2 = mod(y * y);
  const xx = mod((y2 - 1n) * modInv(mod(D * y2 + 1n)));
  let x = modPow(xx, (P + 3n) / 8n);
  if (mod(x * x - xx) !== 0n) x = mod(x * I);
  if (mod(x * x - xx) !== 0n) return null;
  if ((x & 1n) !== 0n) x = P - x;
  return x;
}

function edAdd([x1, y1], [x2, y2]) {
  const dx = mod(D * x1 * x2 * y1 * y2);
  const x3 = mod((x1 * y2 + x2 * y1) * modInv(1n + dx));
  const y3 = mod((y1 * y2 + x1 * x2) * modInv(1n - dx));
  return [x3, y3];
}

function edMul(pt, k) {
  let r = [0n, 1n];
  let q = pt;
  let e = k;
  while (e > 0n) {
    if (e & 1n) r = edAdd(r, q);
    q = edAdd(q, q);
    e >>= 1n;
  }
  return r;
}

function bytesToLeBigInt(buf) {
  let val = 0n;
  for (let i = buf.length - 1; i >= 0; i--) val = (val << 8n) | BigInt(buf[i]);
  return val;
}

function encodePoint([x, y]) {
  const out = Buffer.alloc(32);
  let v = y;
  for (let i = 0; i < 32; i++) {
    out[i] = Number(v & 0xffn);
    v >>= 8n;
  }
  if ((x & 1n) === 1n) out[31] |= 0x80;
  return out;
}

let found = null;
for (let c = 0; c < 256; c++) {
  const ctr = Buffer.alloc(4);
  ctr.writeUInt32BE(c, 0);
  const h = crypto.createHash("sha256").update(SEED).update(ctr).digest();
  const y = bytesToLeBigInt(h) & ((1n << 255n) - 1n);
  if (y >= P) continue;
  let x = xRecover(y);
  if (x === null) continue;
  if (((h[31] >> 7) & 1) !== Number(x & 1n)) x = P - x;
  const Q = edMul([x, y], 8n);
  if (Q[0] === 0n && Q[1] === 1n) continue;
  const checkL = edMul(Q, L);
  if (checkL[0] !== 0n || checkL[1] !== 1n) throw new Error("Subgroup order check failed!");
  const pk = encodePoint(Q);
  found = { counter: c, hex: pk.toString("hex"), g: StrKey.encodeEd25519PublicKey(pk) };
  break;
}

if (!found) throw new Error("No NUMS point found");
if (found.hex !== EXPECTED_HEX || found.g !== EXPECTED_G) {
  throw new Error(`Mismatch! got=${found.hex} (${found.g}) expected=${EXPECTED_HEX} (${EXPECTED_G})`);
}

console.log("PASS — QuantumMux v3.0 NUMS Proof-of-Shor Canary Verified Independently:");
console.log(`  Seed:             "QuantumMux:NUMS:ProofOfShorCanary:StellarProtocol30:v1" || ${found.counter}`);
console.log(`  Cofactor Cleared: 8 * P != O, l * (8 * P) == O (Prime-Order Subgroup)`);
console.log(`  Public Key (hex): ${found.hex}`);
console.log(`  Stellar StrKey:   ${found.g}`);
console.log("  Zero Backdoor:    Discrete logarithm is provably unknown unless Curve25519/Ed25519 is broken.");
