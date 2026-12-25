import { Inject, Injectable } from "@nestjs/common";
import { PRISMA_CLIENT, nullIfMissing, toDbId, type PrismaClient } from "../../core/prisma";
import type { MediaFile, Prisma } from "../../generated/prisma/client";
import { MediaRepository, type MediaFileRecord } from "./media.repository";

const toJson = (variants: MediaFileRecord["variants"]) => variants as Prisma.InputJsonValue | undefined;

function toRecord(row: MediaFile): MediaFileRecord {
  const id = row.id.toString();
  return {
    id,
    url: `http://localhost:4000/api/media/${id}`,
    ownerUserId: row.ownerUserId.toString(),
    bucket: row.bucket,
    objectKey: row.objectKey,
    mimeType: row.mimeType,
    sizeBytes: Number(row.sizeBytes),
    sha256: row.sha256,
    accessLevel: row.accessLevel,
    status: row.status,
    variants: (row.variants ?? undefined) as MediaFileRecord["variants"],
    retainUntil: row.retainUntil ? row.retainUntil.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class PrismaMediaRepository extends MediaRepository {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient) {
    super();
  }

  async create(file: Omit<MediaFileRecord, "id" | "createdAt">): Promise<MediaFileRecord> {
    const created = await this.prisma.mediaFile.create({
      data: {
        ownerUserId: BigInt(file.ownerUserId),
        bucket: file.bucket,
        objectKey: file.objectKey,
        mimeType: file.mimeType,
        sizeBytes: BigInt(file.sizeBytes),
        sha256: file.sha256,
        accessLevel: file.accessLevel,
        status: file.status,
        variants: toJson(file.variants),
        retainUntil: file.retainUntil ? new Date(file.retainUntil) : null,
      },
    });
    return toRecord(created);
  }

  async findById(id: string): Promise<MediaFileRecord | null> {
    const key = toDbId(id);
    if (key === null) return null;
    const row = await this.prisma.mediaFile.findUnique({ where: { id: key } });
    return row ? toRecord(row) : null;
  }

  async findByObjectKey(objectKey: string): Promise<MediaFileRecord | null> {
    const row = await this.prisma.mediaFile.findUnique({ where: { objectKey } });
    return row ? toRecord(row) : null;
  }

  async updateStatus(
    id: string,
    status: MediaFileRecord["status"],
    patch?: Partial<MediaFileRecord>,
  ): Promise<MediaFileRecord | null> {
    const key = toDbId(id);
    if (key === null) return null;
    const row = await nullIfMissing(
      this.prisma.mediaFile.update({
        where: { id: key },
        data: {
          status,
          variants: toJson(patch?.variants),
          sha256: patch?.sha256,
          sizeBytes: patch?.sizeBytes === undefined ? undefined : BigInt(patch.sizeBytes),
        },
      }),
    );
    return row ? toRecord(row) : null;
  }
}
