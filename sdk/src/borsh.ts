// Minimal little-endian Borsh helpers for instruction data and account reads.
import { getAddressDecoder, getAddressEncoder, type Address } from "@solana/kit";

const addrEnc = getAddressEncoder();
const addrDec = getAddressDecoder();

export const u8 = (v: number): Uint8Array => Uint8Array.of(v);

export function u16(v: number): Uint8Array {
  const out = new Uint8Array(2);
  new DataView(out.buffer).setUint16(0, v, true);
  return out;
}

export function u32(v: number): Uint8Array {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, v, true);
  return out;
}

export function u64(v: bigint): Uint8Array {
  if (v < 0n || v >= 1n << 64n) throw new Error("u64 out of range");
  const out = new Uint8Array(8);
  new DataView(out.buffer).setBigUint64(0, v, true);
  return out;
}

/** Borsh string: u32 byte length, then the UTF-8 bytes. */
export function str(s: string): Uint8Array {
  const b = new TextEncoder().encode(s);
  return concat(u32(b.length), b);
}

export const addressBytes = (a: string): Uint8Array => new Uint8Array(addrEnc.encode(a as Address));

export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);

export const readU16 = (b: Uint8Array, o: number): number => view(b).getUint16(o, true);
export const readU64 = (b: Uint8Array, o: number): bigint => view(b).getBigUint64(o, true);
export const readI64 = (b: Uint8Array, o: number): bigint => view(b).getBigInt64(o, true);
export const readAddress = (b: Uint8Array, o: number): Address => addrDec.decode(b.subarray(o, o + 32));

export function startsWith(b: Uint8Array, prefix: readonly number[]): boolean {
  if (b.length < prefix.length) return false;
  for (let i = 0; i < prefix.length; i++) if (b[i] !== prefix[i]) return false;
  return true;
}
