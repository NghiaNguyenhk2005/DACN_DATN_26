import { createSeed } from "@farmery/mock-data";
import { syncSequence } from "../../core/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { demoMediaId, seedDemoMedia } from "../media/prisma-media-urls";
import { seedCertifications } from "./in-memory-supplier.repository";

// Nhà cung cấp 101 gắn tài khoản seller@farmery.vn (201); các nhà cung cấp còn lại có chủ hồ sơ riêng, không đăng nhập được.
const OWNER_USER_IDS: Record<string, bigint> = { "101": 201n, "102": 205n, "103": 206n, "104": 207n, "105": 208n };

/** Nạp nhà cung cấp và chứng nhận mẫu; bản ghi đã có thì giữ nguyên. */
export async function seedDemoSuppliers(tx: Prisma.TransactionClient): Promise<void> {
  const profiles = createSeed().supplierProfiles;
  await seedDemoMedia(tx, profiles.flatMap((p) => (p.avatarUrl ? [p.avatarUrl] : [])));
  await tx.user.createMany({
    skipDuplicates: true,
    data: profiles
      .filter((p) => p.id !== "101")
      .map((p) => ({ id: OWNER_USER_IDS[p.id]!, fullName: p.displayName, status: "active" as const })),
  });
  await tx.supplier.createMany({
    skipDuplicates: true,
    data: profiles.map((p) => ({
      id: BigInt(p.id),
      userId: OWNER_USER_IDS[p.id]!,
      displayName: p.displayName,
      description: p.description,
      avatarFileId: p.avatarUrl ? demoMediaId(p.avatarUrl) : null,
      growingRegion: p.growingRegion,
      growingAreaCode: p.growingAreaCode,
      taxType: p.displayName.startsWith("HTX") ? ("enterprise_coop" as const) : ("household_business" as const),
      status: "active" as const,
    })),
  });
  await tx.certification.createMany({
    skipDuplicates: true,
    data: seedCertifications(profiles).map((c) => ({
      id: BigInt(c.id),
      supplierId: BigInt(c.supplierId),
      type: c.type,
      certificateNumber: c.certificateNumber,
      issuingAuthority: c.issuingAuthority,
      issuedDate: new Date(c.issuedDate),
      expiryDate: new Date(c.expiryDate),
      approvalStatus: c.status === "approved" ? ("approved" as const) : ("rejected" as const),
      rejectReason: c.rejectReason,
      createdAt: new Date(c.createdAt),
    })),
  });
  for (const table of ["identity.users", "supplier.suppliers", "supplier.certifications"]) await syncSequence(tx, table);
}

/** Đưa chứng nhận và hồ sơ nhà cung cấp về đúng dữ liệu mẫu (POST /dev/reset). */
export async function resetDemoSuppliers(tx: Prisma.TransactionClient): Promise<void> {
  await tx.supportAssignment.deleteMany();
  await tx.certification.deleteMany();
  await tx.supplier.deleteMany();
  await seedDemoSuppliers(tx);
}
