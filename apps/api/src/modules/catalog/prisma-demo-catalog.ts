import { createSeed, products as demoProducts } from "@farmery/mock-data";
import { syncSequence } from "../../core/prisma";
import type { Prisma } from "../../generated/prisma/client";
import { demoMediaId, seedDemoMedia } from "../media/prisma-media-urls";

const PRICED_BY = 301n;

/** Nạp sản phẩm, tin bán, giá sỉ, lô và nhật ký mẫu; bản ghi đã có thì giữ nguyên. */
export async function seedDemoCatalog(tx: Prisma.TransactionClient): Promise<void> {
  const seed = createSeed();
  await seedDemoMedia(tx, [...seed.products, ...seed.farmingLogs].flatMap((item) => item.imageUrls));

  await tx.product.createMany({
    skipDuplicates: true,
    data: demoProducts.map((p) => ({
      id: BigInt(p.id),
      supplierId: BigInt(p.supplier.id),
      categoryId: BigInt(p.categoryId),
      name: p.name,
      description: p.description,
      unit: p.unit,
      imageIds: p.imageUrls.map(demoMediaId),
      referenceRetailPrice: p.listing?.unitPrice ?? null,
      seasonality: p.seasonality ?? null,
      certificationTypes: p.certifications,
      inSeason: p.inSeason,
      status: "approved" as const,
    })),
  });
  await tx.listing.createMany({
    skipDuplicates: true,
    data: demoProducts.flatMap((p) =>
      p.listing
        ? [{ id: BigInt(p.listing.id), productId: BigInt(p.id), saleUnit: p.listing.saleUnit, unitPrice: p.listing.unitPrice, status: "active" as const, pricedBy: PRICED_BY }]
        : [],
    ),
  });
  await tx.priceTier.createMany({
    skipDuplicates: true,
    data: demoProducts.flatMap((p) =>
      (p.wholesale?.tiers ?? []).map((tier, i) => ({
        id: BigInt(p.id) * 100n + BigInt(i + 1),
        productId: BigInt(p.id),
        minQty: tier.minQuantity,
        unitPrice: tier.unitPrice,
        leadTimeDays: p.wholesale!.leadTimeDays,
        saleUnit: p.wholesale!.saleUnit,
        validFrom: new Date("2026-10-01"),
      })),
    ),
  });
  await tx.batch.createMany({
    skipDuplicates: true,
    data: seed.batches.map((b) => ({
      id: BigInt(b.id),
      productId: BigInt(b.productId),
      batchCode: b.batchCode,
      harvestDate: new Date(b.harvestDate),
      bestBefore: new Date(b.bestBefore),
      declaredQuantity: b.declaredQuantity,
      qrToken: b.traceCode ?? `unpublished-${b.id}`,
      status: b.status,
      rejectReason: b.recallReason ?? b.rejectReason ?? null,
      recalledAt: b.recalledAt ? new Date(b.recalledAt) : null,
      createdAt: new Date(b.createdAt),
    })),
  });
  await tx.farmingLog.createMany({
    skipDuplicates: true,
    data: seed.farmingLogs.map((l) => ({
      id: BigInt(l.id),
      batchId: BigInt(l.batchId),
      activityDate: new Date(l.activityDate),
      activity: l.activity,
      description: l.description ?? null,
      imageIds: l.imageUrls.map(demoMediaId),
      supersedesId: l.supersedesId ? BigInt(l.supersedesId) : null,
      enteredBy: BigInt(l.enteredBy.userId),
      createdAt: new Date(l.createdAt),
    })),
  });
  for (const table of ["catalog.products", "retail.listings", "wholesale.price_tiers", "catalog.batches", "catalog.farming_logs"]) {
    await syncSequence(tx, table);
  }
}

/** Cơ sở dữ liệu nạp trước khi có cột ảnh, chứng nhận: bổ sung cho sản phẩm mẫu còn trống ảnh. */
export async function backfillDemoProducts(tx: Prisma.TransactionClient): Promise<void> {
  for (const p of demoProducts) {
    await tx.product.updateMany({
      where: { id: BigInt(p.id), supplierId: BigInt(p.supplier.id), OR: [{ imageIds: { isEmpty: true } }, { imageIds: { equals: null } }] },
      data: {
        imageIds: p.imageUrls.map(demoMediaId),
        certificationTypes: p.certifications,
        inSeason: p.inSeason,
        seasonality: p.seasonality ?? null,
      },
    });
  }
}

/** Đưa sản phẩm, lô, nhật ký, giá sỉ về đúng dữ liệu mẫu (POST /dev/reset). Tin bán không đổi khi chạy nên giữ nguyên. */
export async function resetDemoCatalog(tx: Prisma.TransactionClient): Promise<void> {
  await tx.farmingLog.deleteMany();
  await tx.batch.deleteMany();
  await tx.productEmbedding.deleteMany();
  await tx.product.deleteMany();
  await tx.priceTier.deleteMany();
  await seedDemoCatalog(tx);
}
