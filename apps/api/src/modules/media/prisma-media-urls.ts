import { createHash } from "node:crypto";
import type { Prisma } from "../../generated/prisma/client";

const DEMO_BUCKET = "demo-external";

const apiUrl = (id: bigint) => `http://localhost:4000/api/media/${id}`;

/** Id tệp nằm trong đường dẫn `/api/media/:id`; null với đường dẫn khác. */
export function mediaIdFromUrl(url: string | null | undefined): bigint | null {
  const id = url?.match(/\/api\/media\/([0-9]{1,18})$/)?.[1];
  return id ? BigInt(id) : null;
}

/** Id cố định theo nội dung URL, nằm trên vùng id tự tăng (≥ 2^56) nên không đụng tệp người dùng tải lên. */
export function demoMediaId(url: string): bigint {
  return (1n << 56n) | BigInt(`0x${createHash("sha256").update(url).digest("hex").slice(0, 12)}`);
}

/** Ảnh mẫu là đường dẫn ngoài: ghi một dòng `media_files` cho mỗi ảnh, `object_key` giữ nguyên URL. */
export async function seedDemoMedia(client: Prisma.TransactionClient, urls: string[]): Promise<void> {
  await client.mediaFile.createMany({
    skipDuplicates: true,
    data: [...new Set(urls)].map((url) => ({
      id: demoMediaId(url),
      ownerUserId: 301n,
      bucket: DEMO_BUCKET,
      objectKey: url,
      mimeType: "image/jpeg",
      sizeBytes: 0n,
      sha256: "",
      accessLevel: "public" as const,
      status: "ready" as const,
    })),
  });
}

/** Đổi id tệp sang URL hiển thị: ảnh mẫu dùng URL gốc, tệp tải lên đi qua API. */
export async function loadMediaUrls(client: Prisma.TransactionClient, ids: bigint[]): Promise<(id: bigint) => string> {
  const external = ids.length
    ? await client.mediaFile.findMany({ where: { id: { in: [...new Set(ids)] }, bucket: DEMO_BUCKET }, select: { id: true, objectKey: true } })
    : [];
  const byId = new Map(external.map((file) => [file.id, file.objectKey]));
  return (id) => byId.get(id) ?? apiUrl(id);
}
