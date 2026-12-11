import { createHmac } from "node:crypto";

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Mã TOTP RFC 6238 (SHA-1, 6 số, 30 giây) từ URI thiết lập, tại thời điểm `at`; `skip` bước để lấy mã của bước khác. */
export function totpCode(uri: string, at: Date, skip = 0): string {
  const encoded = new URL(uri).searchParams.get("secret")!;
  let bits = 0;
  let acc = 0;
  const bytes: number[] = [];
  for (const ch of encoded) {
    acc = (acc << 5) | BASE32.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((acc >> bits) & 255);
    }
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at.getTime() / 30_000) + skip));
  const digest = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const offset = digest[digest.length - 1]! & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
