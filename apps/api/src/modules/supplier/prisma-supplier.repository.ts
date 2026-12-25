import { Inject, Injectable } from "@nestjs/common";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { PRISMA_CLIENT, inPrismaTransaction, nullIfMissing, toDbId, type PrismaClient } from "../../core/prisma";
import type { ApprovalStatus, Certification as CertificationRow, Prisma } from "../../generated/prisma/client";
import { productInclude, toProductCard, toProductRecords } from "../catalog/prisma-product-records";
import { loadMediaUrls, mediaIdFromUrl } from "../media/prisma-media-urls";
import { resetDemoSuppliers } from "./prisma-demo-suppliers";
import { SupplierRepository, type CertificationRecord, type SupplierProfile } from "./supplier.repository";

const day = (date: Date) => date.toISOString().slice(0, 10);

// Hợp đồng dùng chung ReviewStatus, cột DB dùng enum approval_status; chứng nhận quá hạn vẫn là "đã duyệt", hiệu lực tính theo ngày.
const TO_CONTRACT: Record<ApprovalStatus, CertificationRecord["status"]> = {
  pending: "pending_review",
  approved: "approved",
  rejected: "rejected",
  expired: "approved",
};

const toApproval = (status: CertificationRecord["status"]): ApprovalStatus =>
  status === "approved" || status === "rejected" ? status : "pending";

function toCertRecord(c: CertificationRow): CertificationRecord {
  return {
    id: c.id.toString(),
    supplierId: c.supplierId.toString(),
    type: c.type,
    certificateNumber: c.certificateNumber,
    issuingAuthority: c.issuingAuthority,
    issuedDate: day(c.issuedDate),
    expiryDate: day(c.expiryDate),
    status: TO_CONTRACT[c.approvalStatus],
    rejectReason: c.rejectReason,
    createdAt: c.createdAt.toISOString(),
    documentUrl: c.evidenceFileId === null ? null : `http://localhost:4000/api/media/${c.evidenceFileId}`,
  };
}

@Injectable()
export class PrismaSupplierRepository extends SupplierRepository implements Resettable {
  constructor(@Inject(PRISMA_CLIENT) private readonly prisma: PrismaClient, registry: DemoResetRegistry) {
    super();
    registry.register(this);
  }

  reset(): Promise<void> {
    return inPrismaTransaction(this.prisma, resetDemoSuppliers);
  }

  private async toProfiles(rows: Prisma.SupplierGetPayload<{ include: { certifications: true } }>[]): Promise<SupplierProfile[]> {
    const supplierIds = rows.map((r) => r.id);
    const [productRows, mediaUrl] = await Promise.all([
      this.prisma.product.findMany({
        where: { supplierId: { in: supplierIds }, status: "approved" },
        include: productInclude,
        orderBy: { id: "asc" },
      }),
      loadMediaUrls(this.prisma, rows.flatMap((r) => r.avatarFileId ?? [])),
    ]);
    const [products, holdings] = await Promise.all([
      toProductRecords(this.prisma, productRows),
      this.prisma.stockHolding.findMany({
        where: { productId: { in: productRows.map((p) => p.id) }, isLocked: false },
        select: { listingId: true, qtyOnHand: true, qtyReserved: true },
      }),
    ]);
    const available = new Map<string, number>();
    for (const h of holdings) {
      const id = h.listingId.toString();
      available.set(id, (available.get(id) ?? 0) + Number(h.qtyOnHand) - Number(h.qtyReserved));
    }
    return rows.map((row) => ({
      id: row.id.toString(),
      displayName: row.displayName,
      description: row.description ?? "",
      growingRegion: row.growingRegion,
      growingAreaCode: row.growingAreaCode,
      avatarUrl: row.avatarFileId === null ? null : mediaUrl(row.avatarFileId),
      reputationScore: null,
      certifications: row.certifications.map((c) => ({
        type: c.type,
        certificateNumber: c.certificateNumber,
        issuingAuthority: c.issuingAuthority,
        issuedDate: day(c.issuedDate),
        expiryDate: day(c.expiryDate),
        valid: c.approvalStatus === "approved",
      })),
      products: products
        .filter((p) => p.supplier.id === row.id.toString())
        .map((p) => toProductCard(p.listing ? { ...p, listing: { ...p.listing, available: available.get(p.listing.id) ?? 0 } } : p)),
    }));
  }

  async findById(id: string): Promise<SupplierProfile | null> {
    const key = toDbId(id);
    if (key === null) return null;
    const row = await this.prisma.supplier.findUnique({ where: { id: key }, include: { certifications: true } });
    return row ? ((await this.toProfiles([row]))[0] ?? null) : null;
  }

  async list(): Promise<SupplierProfile[]> {
    const rows = await this.prisma.supplier.findMany({
      where: { status: "active" },
      include: { certifications: true },
      orderBy: { id: "asc" },
    });
    return this.toProfiles(rows);
  }

  async listCertifications(supplierId: string): Promise<CertificationRecord[]> {
    const key = toDbId(supplierId);
    if (key === null) return [];
    const rows = await this.prisma.certification.findMany({ where: { supplierId: key }, orderBy: { id: "asc" } });
    return rows.map(toCertRecord);
  }

  async findCertification(id: string): Promise<CertificationRecord | null> {
    const key = toDbId(id);
    if (key === null) return null;
    const row = await this.prisma.certification.findUnique({ where: { id: key } });
    return row ? toCertRecord(row) : null;
  }

  async addCertification(record: Omit<CertificationRecord, "id">): Promise<CertificationRecord> {
    const row = await this.prisma.certification.create({
      data: {
        supplierId: BigInt(record.supplierId),
        type: record.type,
        certificateNumber: record.certificateNumber,
        issuingAuthority: record.issuingAuthority,
        evidenceFileId: mediaIdFromUrl(record.documentUrl),
        issuedDate: new Date(record.issuedDate),
        expiryDate: new Date(record.expiryDate),
        approvalStatus: toApproval(record.status),
        rejectReason: record.rejectReason,
        createdAt: new Date(record.createdAt),
      },
    });
    return toCertRecord(row);
  }

  async updateCertification(id: string, patch: Partial<CertificationRecord>): Promise<CertificationRecord | null> {
    const key = toDbId(id);
    if (key === null) return null;
    const row = await nullIfMissing(
      this.prisma.certification.update({
        where: { id: key },
        data: {
          approvalStatus: patch.status === undefined ? undefined : toApproval(patch.status),
          rejectReason: patch.rejectReason,
          certificateNumber: patch.certificateNumber,
          issuingAuthority: patch.issuingAuthority,
        },
      }),
    );
    return row ? toCertRecord(row) : null;
  }
}
